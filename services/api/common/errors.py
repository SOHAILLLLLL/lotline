"""Uniform API error envelope: {"error": {"code", "message", "details"}} (api-spec.md)."""

from typing import Any

from rest_framework import exceptions
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler


def _first_code(codes: Any) -> str | None:
    if isinstance(codes, str):
        return codes
    if isinstance(codes, list) and codes:
        return _first_code(codes[0])
    if isinstance(codes, dict) and codes:
        return _first_code(next(iter(codes.values())))
    return None


def exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    response = drf_exception_handler(exc, context)
    if response is None:
        return None  # Unhandled -> Django returns 500 and the error is logged.

    if isinstance(exc, exceptions.ValidationError):
        body = {"code": "validation_error", "message": "Invalid input.", "details": exc.detail}
    elif isinstance(exc, exceptions.APIException):
        code = _first_code(exc.get_codes()) or exc.default_code
        message = exc.detail if isinstance(exc.detail, str) else str(exc.default_detail)
        details: dict[str, Any] = {}
        extra = getattr(exc, "extra_details", None)
        if isinstance(extra, dict):
            details = extra
        body = {"code": str(code), "message": str(message), "details": details}
    else:  # pragma: no cover - drf only handles APIException/Http404/PermissionDenied
        body = {"code": "error", "message": str(exc), "details": {}}

    response.data = {"error": body}
    return response


class LotLineAPIException(exceptions.APIException):
    """APIException that carries structured ``details`` into the error envelope."""

    def __init__(
        self,
        message: str,
        code: str,
        status_code: int,
        details: dict[str, Any] | None = None,
    ) -> None:
        self.status_code = status_code
        self.extra_details = details or {}
        super().__init__(detail=message, code=code)
