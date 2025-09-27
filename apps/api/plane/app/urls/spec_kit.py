from django.urls import path

from plane.app.views import (
    ImplementationPlanViewSet,
    SpecificationViewSet,
    SpecificationWorkflowViewSet,
    TaskBreakdownViewSet,
)


urlpatterns = [
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/issues/<uuid:issue_id>/specification/",
        SpecificationViewSet.as_view({"get": "retrieve", "post": "create", "put": "update"}),
        name="app-spec-kit-specification",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/<uuid:specification_id>/workflow/",
        SpecificationWorkflowViewSet.as_view(),
        name="app-spec-kit-workflow",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/<uuid:specification_id>/plan/",
        ImplementationPlanViewSet.as_view({"get": "retrieve", "post": "create", "put": "update"}),
        name="app-spec-kit-plan",
    ),
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/plans/<uuid:plan_id>/tasks/",
        TaskBreakdownViewSet.as_view({"get": "list", "post": "create"}),
        name="app-spec-kit-tasks",
    ),
    # 添加获取项目所有规范的端点
    path(
        "workspaces/<str:workspace_slug>/projects/<uuid:project_id>/specifications/",
        SpecificationViewSet.as_view({"get": "list"}),
        name="app-spec-kit-specifications",
    ),
]
