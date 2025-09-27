from django.urls import path

from plane.app.views.spec_kit import (
    ImplementationPlanViewSet,
    SpecificationViewSet,
    SpecificationWorkflowViewSet,
    TaskBreakdownViewSet,
)

urlpatterns = [
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/",
        SpecificationViewSet.as_view({"get": "list"}),
        name="spec-kit-specifications",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/specification/",
        SpecificationViewSet.as_view({"get": "retrieve", "post": "create", "put": "update"}),
        name="spec-kit-specification",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/<uuid:specification_id>/workflow/",
        SpecificationWorkflowViewSet.as_view(),
        name="spec-kit-workflow",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/<uuid:specification_id>/plan/",
        ImplementationPlanViewSet.as_view({"get": "retrieve", "post": "create", "put": "update"}),
        name="spec-kit-plan",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/plans/<uuid:plan_id>/tasks/",
        TaskBreakdownViewSet.as_view({"get": "list", "post": "create"}),
        name="spec-kit-tasks",
    ),
]




