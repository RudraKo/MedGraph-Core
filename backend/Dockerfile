# ─────────────────────────────────────────────────────────────────────────────
# Mediko Knowledge — Production Dockerfile
#
# Multi-stage build:
#   1. Install Python deps in a builder stage
#   2. Copy into a slim runtime image
# ─────────────────────────────────────────────────────────────────────────────

FROM python:3.12-slim AS builder

WORKDIR /build
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# ─── Runtime ─────────────────────────────────────────────────────────────────

FROM python:3.12-slim

LABEL maintainer="Mediko Knowledge <team@mediko.dev>"
LABEL description="Healthcare Drug Intelligence Platform API"

# Non-root user
RUN groupadd -r mediko && useradd --no-log-init -r -g mediko mediko

WORKDIR /app
COPY --from=builder /install /usr/local
COPY . .

RUN chown -R mediko:mediko /app
USER mediko

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
    CMD python -c "import httpx; httpx.get('http://localhost:8000/health').raise_for_status()"

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "4"]
