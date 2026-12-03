import django_stubs_ext
from django.apps import AppConfig


class CommonConfig(AppConfig):
    name = "common"

    def ready(self) -> None:
        # Let DRF generic views accept type parameters at runtime (types only, no behaviour).
        from rest_framework import generics

        django_stubs_ext.monkeypatch(extra_classes=[generics.GenericAPIView])
