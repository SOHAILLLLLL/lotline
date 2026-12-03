"""Client IP resolution behind a known number of trusted proxies.

Shares DRF's ``NUM_PROXIES`` setting so throttling and audit use the same answer. With 0
proxies the header is ignored entirely; ``X-Forwarded-For`` is client-controlled and must
never be trusted beyond the configured hop count.
"""

from django.http import HttpRequest
from rest_framework.settings import api_settings


def client_ip(request: HttpRequest) -> str | None:
    remote_addr = request.META.get("REMOTE_ADDR")
    num_proxies = api_settings.NUM_PROXIES or 0
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if num_proxies > 0 and xff:
        addresses = [a.strip() for a in str(xff).split(",") if a.strip()]
        if addresses:
            return addresses[-min(num_proxies, len(addresses))]
    return str(remote_addr) if remote_addr else None
