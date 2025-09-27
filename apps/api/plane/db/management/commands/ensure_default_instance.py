"""Ensure a default instance and admin user exist for local development."""

from __future__ import annotations

import os

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import OperationalError, ProgrammingError, transaction
from django.utils import timezone

from plane.db.models import (
    Profile,
    Project,
    ProjectMember,
    Specification,
    User,
    Workspace,
    WorkspaceMember,
)
from plane.license.models import Instance, InstanceAdmin


class Command(BaseCommand):
    help = "Create a default instance and admin user if they do not exist."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            dest="email",
            default=os.environ.get("PLANE_DEFAULT_ADMIN_EMAIL", "admin@example.com"),
            help="Admin email to bootstrap (default: admin@example.com)",
        )
        parser.add_argument(
            "--password",
            dest="password",
            default=os.environ.get("PLANE_DEFAULT_ADMIN_PASSWORD", "admin123456"),
            help="Admin password to bootstrap (default: admin123456)",
        )
        parser.add_argument(
            "--first-name",
            dest="first_name",
            default=os.environ.get("PLANE_DEFAULT_ADMIN_FIRST_NAME", "Plane"),
            help="Admin first name (default: Plane)",
        )
        parser.add_argument(
            "--last-name",
            dest="last_name",
            default=os.environ.get("PLANE_DEFAULT_ADMIN_LAST_NAME", "Admin"),
            help="Admin last name (default: Admin)",
        )
        parser.add_argument(
            "--instance-name",
            dest="instance_name",
            default=os.environ.get("PLANE_DEFAULT_INSTANCE_NAME", "Plane Local"),
            help="Instance name (default: Plane Local)",
        )

    def handle(self, *args, **options):
        try:
            with transaction.atomic():
                self._ensure_instance(options)
                self._ensure_workspace_and_project()
        except (ProgrammingError, OperationalError):
            self.stdout.write(
                self.style.WARNING(
                    "Instance tables not ready (have you run migrations yet?). Skipping bootstrap."
                )
            )
        except Exception as exc:  # pragma: no cover - defensive
            self.stderr.write(self.style.ERROR(f"Failed to ensure default instance: {exc}"))
            raise
        else:
            self.stdout.write(self.style.SUCCESS("Default instance ensured."))

    def _ensure_instance(self, options):
        instance_name = options["instance_name"].strip() or "Plane Local"
        instance, created = Instance.objects.get_or_create(
            defaults={
                "instance_name": instance_name,
                "is_setup_done": True,
                "last_checked_at": timezone.now(),
            }
        )

        if created:
            self.stdout.write(self.style.NOTICE(f"Created instance '{instance_name}'."))
        elif not instance.is_setup_done:
            instance.is_setup_done = True
            instance.instance_name = instance.instance_name or instance_name
            instance.save(update_fields=["is_setup_done", "instance_name"])
            self.stdout.write(self.style.NOTICE("Marked existing instance as setup done."))

        admin_email = options["email"].strip().lower()
        first_name = options["first_name"].strip() or "Plane"
        last_name = options["last_name"].strip() or "Admin"
        password = options["password"] or "admin123456"

        user_defaults = {
            "first_name": first_name,
            "last_name": last_name,
            "username": admin_email,
            "is_active": True,
        }

        user, user_created = User.objects.get_or_create(email=admin_email, defaults=user_defaults)

        if user_created:
            user.password = make_password(password)
            user.last_active = timezone.now()
            user.save(update_fields=["password", "last_active"])
            Profile.objects.get_or_create(user=user, defaults={"company_name": instance_name})
            self.stdout.write(self.style.NOTICE(f"Created admin user {admin_email}."))
        else:
            updated_fields = []
            if not user.is_active:
                user.is_active = True
                updated_fields.append("is_active")
            if user.username != admin_email:
                user.username = admin_email
                updated_fields.append("username")
            if first_name and user.first_name != first_name:
                user.first_name = first_name
                updated_fields.append("first_name")
            if last_name and user.last_name != last_name:
                user.last_name = last_name
                updated_fields.append("last_name")
            if updated_fields:
                user.save(update_fields=updated_fields)

        InstanceAdmin.objects.get_or_create(user=user, instance=instance, defaults={"role": 20})
        self.stdout.write(self.style.NOTICE("Ensured default instance admin assignment."))

        # Persist helpful defaults for downstream services
        if getattr(settings, "ADMIN_BASE_URL", None):
            self.stdout.write(
                self.style.WARNING(
                    "ADMIN_BASE_URL is set; God Mode will still be accessible. Set it empty to disable."
                )
            )

    def _ensure_workspace_and_project(self):
        default_workspace_slug = os.environ.get("PLANE_DEFAULT_WORKSPACE_SLUG", "default-workspace")
        default_workspace_name = os.environ.get("PLANE_DEFAULT_WORKSPACE_NAME", "Default Workspace")
        default_project_name = os.environ.get("PLANE_DEFAULT_PROJECT_NAME", "示例项目")
        default_project_identifier = os.environ.get("PLANE_DEFAULT_PROJECT_IDENTIFIER", "DEMO")

        admin_email = os.environ.get("PLANE_DEFAULT_ADMIN_EMAIL", "admin@example.com").strip().lower()
        admin_user = User.objects.filter(email=admin_email).first()
        if not admin_user:
            self.stdout.write(
                self.style.WARNING(
                    "Admin user not found while creating default workspace/project. Skipping workspace bootstrap."
                )
            )
            return

        workspace, ws_created = Workspace.objects.get_or_create(
            slug=default_workspace_slug,
            defaults={
                "name": default_workspace_name,
                "owner": admin_user,
            },
        )

        if ws_created:
            self.stdout.write(
                self.style.NOTICE(
                    f"Created default workspace '{default_workspace_name}' ({default_workspace_slug})."
                )
            )
        elif workspace.owner_id != admin_user.id:
            workspace.owner = admin_user
            workspace.save(update_fields=["owner"])

        WorkspaceMember.objects.get_or_create(
            workspace=workspace,
            member=admin_user,
            defaults={"role": 20},
        )

        project, project_created = Project.objects.get_or_create(
            workspace=workspace,
            name=default_project_name,
            defaults={
                "identifier": default_project_identifier,
                "project_lead": admin_user,
                "default_assignee": admin_user,
                "module_view": True,
                "cycle_view": True,
                "issue_views_view": True,
                "page_view": True,
            },
        )

        if project_created:
            project.default_assignee = admin_user
            project.project_lead = admin_user
            project.save(update_fields=["default_assignee", "project_lead"])
            self.stdout.write(
                self.style.NOTICE(
                    f"Created default project '{default_project_name}' ({default_project_identifier})."
                )
            )
        else:
            updates = []
            if project.default_assignee_id != admin_user.id:
                project.default_assignee = admin_user
                updates.append("default_assignee")
            if project.project_lead_id != admin_user.id:
                project.project_lead = admin_user
                updates.append("project_lead")
            if updates:
                project.save(update_fields=updates)

        ProjectMember.objects.get_or_create(
            project=project,
            member=admin_user,
            defaults={"role": 20},
        )

        if not Specification.objects.filter(project=project).exists():
            seed_issue_count = int(os.environ.get("PLANE_DEFAULT_SEED_ISSUE_COUNT", "5"))
            self.stdout.write(
                self.style.NOTICE(
                    "Seeding default Spec Kit demo data..."
                )
            )
            call_command(
                "seed_spec_kit_demo",
                str(project.id),
                owner_email=admin_user.email,
                issue_count=seed_issue_count,
                clear=False,
            )

