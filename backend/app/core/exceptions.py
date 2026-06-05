"""
Mediko Knowledge — Domain Exceptions.

Every exception carries a human-readable message and an HTTP status code so
the global exception handler can translate it into a consistent JSON envelope.
"""

from __future__ import annotations


class AppException(Exception):
    """Root exception for all Mediko Knowledge business errors."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class NotFoundError(AppException):
    """Raised when a requested resource does not exist."""

    def __init__(self, resource: str, identifier: str) -> None:
        super().__init__(
            message=f"{resource} with identifier '{identifier}' not found.",
            status_code=404,
        )
        self.resource = resource
        self.identifier = identifier


class ValidationError(AppException):
    """Raised when input fails domain-level validation."""

    def __init__(self, message: str) -> None:
        super().__init__(message=message, status_code=422)


class ExternalServiceError(AppException):
    """Raised when an upstream service (e.g. OpenFDA) is unreachable or unhealthy."""

    def __init__(self, service: str, message: str) -> None:
        super().__init__(
            message=f"External service '{service}' error: {message}",
            status_code=502,
        )
        self.service = service
