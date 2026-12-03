"""Settings for the automated test suite. Never used outside tests.

The test database comes ONLY from LOTLINE_TEST_DATABASE_URL (default: local Postgres). An
ambient DATABASE_URL is deliberately ignored so tests can never touch a real database.
"""

import os

os.environ["DATABASE_URL"] = os.environ.get(
    "LOTLINE_TEST_DATABASE_URL", "postgres://lotline:lotline@localhost:5432/lotline"
)
os.environ.setdefault(
    "DJANGO_SECRET_KEY", "test-only-key-not-a-secret-0123456789abcdefghijklmnopqrstuvwxyz"
)
os.environ["LOTLINE_AUTH_THROTTLE"] = "10000/min"

from .settings import *  # noqa: F403

# Fast hashing in tests only; production uses Argon2id (see settings.PASSWORD_HASHERS).
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# The test client speaks plain HTTP; production keeps the redirect (settings.SECURE_SSL_REDIRECT).
SECURE_SSL_REDIRECT = False
