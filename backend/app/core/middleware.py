from __future__ import annotations

import time
import uuid
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import JSONResponse, Response
import structlog

from app.core.config import get_settings
from app.core.cache import cache_manager

logger = structlog.get_logger(__name__)


class CorrelationIdMiddleware(BaseHTTPMiddleware):
    """Propagates X-Request-ID headers and populates log context."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        
        # Store correlation ID in request state
        request.state.request_id = request_id

        # Bind request_id to structlog context local storage
        structlog.contextvars.bind_contextvars(request_id=request_id)

        start_time = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception as exc:
            logger.exception("request_unhandled_exception", path=request.url.path, error=str(exc))
            # Return sanitised JSON response for uncaught errors (Medium finding)
            response = JSONResponse(
                status_code=500,
                content={"success": False, "error": "An internal server error occurred."}
            )
        finally:
            process_time = time.perf_counter() - start_time
            logger.info(
                "request_finished",
                path=request.url.path,
                method=request.method,
                status_code=response.status_code if hasattr(response, "status_code") else 500,
                duration_ms=round(process_time * 1000, 2),
            )
            # Clear local log binding context
            structlog.contextvars.clear_contextvars()

        # Add correlation header to response
        response.headers["X-Request-ID"] = request_id
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Redis-backed IP rate limiter with graceful offline fallback."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        settings = get_settings()
        
        # Bypass rate limits for health checks
        if request.url.path in ("/health", "/health/ready", "/"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        key = f"rate_limit:{client_ip}"

        try:
            # Check rate limit using Redis cache manager
            current_hits = await cache_manager.get(key)
            if current_hits is not None:
                hits = int(current_hits)
                if hits >= settings.rate_limit_per_minute:
                    logger.warning("rate_limit_exceeded", ip=client_ip, hits=hits)
                    return JSONResponse(
                        status_code=429,
                        content={"success": False, "error": "Too many requests. Please try again later."}
                    )
                
                # Increment hits
                redis_client = cache_manager._get_client()
                if redis_client:
                    await redis_client.incr(key)
            else:
                # Key doesn't exist, set initial value
                await cache_manager.set(key, 1, ttl=60)
        except Exception as exc:
            # Resiliency fallback: log error but do not block client request
            logger.warning("rate_limiter_error", error=str(exc))

        return await call_next(request)
