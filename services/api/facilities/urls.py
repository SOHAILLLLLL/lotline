from django.urls import path

from .views import FacilityView

urlpatterns = [path("facility", FacilityView.as_view(), name="facility")]
