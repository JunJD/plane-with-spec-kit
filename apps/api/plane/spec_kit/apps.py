"""Spec Kit Django app configuration."""

from django.apps import AppConfig


class SpecKitConfig(AppConfig):
    """Configuration for the Spec Kit app."""
    
    default_auto_field = "django.db.models.BigAutoField"
    name = "plane.spec_kit"
    verbose_name = "Spec Kit"
