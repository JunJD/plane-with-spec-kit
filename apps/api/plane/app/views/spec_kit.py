"""App views for Spec Kit workflow."""

from rest_framework import status
from rest_framework.response import Response

from plane.app.serializers import (
    ImplementationPlanSerializer,
    SpecificationSerializer,
    SpecificationWorkflowHistorySerializer,
    TaskBreakdownSerializer,
)
from plane.app.views.base import BaseViewSet, BaseAPIView
from plane.db.models import ImplementationPlan, Issue, Specification, TaskBreakdown
from plane.spec_kit.domain.services.workflow import (
    WorkflowTransitionResult,
    transition_specification,
)


class SpecificationViewSet(BaseViewSet):
    """Handle specification CRUD operations."""
    model = Specification
    serializer_class = SpecificationSerializer

    def get_queryset(self):
        queryset = (
            super()
            .get_queryset()
            .select_related("workspace", "project", "issue", "author")
        )

        request = getattr(self, "request", None)
        workspace = getattr(request, "workspace", None) or self.kwargs.get("workspace")
        project = getattr(request, "project", None) or self.kwargs.get("project")
        workspace_slug = self.kwargs.get("workspace_slug")
        project_id = self.kwargs.get("project_id")

        if workspace:
            queryset = queryset.filter(workspace=workspace)
        elif workspace_slug:
            queryset = queryset.filter(workspace__slug=workspace_slug)

        if project:
            queryset = queryset.filter(project=project)
        elif project_id:
            queryset = queryset.filter(project_id=project_id)

        return queryset

    def retrieve(self, request, *args, **kwargs):
        """Get specification by issue ID."""
        issue_id = kwargs.get("issue_id")
        if issue_id:
            specification = self.get_queryset().filter(issue_id=issue_id).first()
            if not specification:
                return Response(status=status.HTTP_404_NOT_FOUND)
            serializer = self.get_serializer(specification)
            return Response(serializer.data)
        return super().retrieve(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        """Create specification for issue."""
        issue_id = kwargs.get("issue_id")
        if not issue_id:
            return Response(
                {"error": "Issue ID is required"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if issue exists
        try:
            issue = Issue.objects.get(
                id=issue_id,
                workspace=request.workspace,
                project=request.project,
            )
        except Issue.DoesNotExist:
            return Response(
                {"error": "Issue not found"}, 
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if specification already exists
        if Specification.objects.filter(issue=issue).exists():
            return Response(
                {"error": "Specification already exists for this issue"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create specification
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            serializer.save(
                issue=issue,
                author=request.user,
                workspace=request.workspace,
                project=request.project,
            )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def update(self, request, *args, **kwargs):
        """Update specification."""
        issue_id = kwargs.get("issue_id")
        if issue_id:
            specification = self.get_queryset().filter(issue_id=issue_id).first()
            if not specification:
                return Response(status=status.HTTP_404_NOT_FOUND)
            
            serializer = self.get_serializer(specification, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        return super().update(request, *args, **kwargs)


class SpecificationWorkflowViewSet(BaseAPIView):
    """Expose workflow state and transition operations for specifications."""

    def get(self, request, workspace_slug, project_id, specification_id):
        """Get workflow state for specification."""
        from plane.db.models import Workspace, Project
        
        # Get workspace and project objects manually
        workspace = Workspace.objects.filter(slug=workspace_slug).first()
        if not workspace:
            return Response({"error": "Workspace not found"}, status=status.HTTP_404_NOT_FOUND)
            
        project = Project.objects.filter(id=project_id, workspace=workspace).first()
        if not project:
            return Response({"error": "Project not found"}, status=status.HTTP_404_NOT_FOUND)
        
        specification = Specification.objects.filter(
            id=specification_id,
            workspace=workspace,
            project=project,
        ).select_related("issue").first()

        if not specification:
            return Response({"error": "Specification not found"}, status=status.HTTP_404_NOT_FOUND)

        allowed_transitions = specification.get_allowed_transitions()
        history = specification.workflow_history.all().order_by("-created_at")
        
        serializer = SpecificationSerializer(specification)
        history_serializer = SpecificationWorkflowHistorySerializer(history, many=True)
        
        return Response(
            {
                "specification": serializer.data,
                "allowed_transitions": allowed_transitions,
                "history": history_serializer.data,
            }
        )

    def post(self, request, workspace_slug, project_id, specification_id):
        """Advance workflow step."""
        from plane.db.models import Workspace, Project
        
        # Get workspace and project objects manually
        workspace = Workspace.objects.filter(slug=workspace_slug).first()
        if not workspace:
            return Response({"error": "Workspace not found"}, status=status.HTTP_404_NOT_FOUND)
            
        project = Project.objects.filter(id=project_id, workspace=workspace).first()
        if not project:
            return Response({"error": "Project not found"}, status=status.HTTP_404_NOT_FOUND)
        
        specification = Specification.objects.filter(
            id=specification_id,
            workspace=workspace,
            project=project,
        ).select_related("issue").first()

        if not specification:
            return Response({"error": "Specification not found"}, status=status.HTTP_404_NOT_FOUND)

        to_step = request.data.get("to_step")
        note = request.data.get("note")
        module_id = request.data.get("module")
        cycle_id = request.data.get("target_cycle")

        try:
            result = transition_specification(
                specification=specification,
                to_step=to_step,
                user=request.user,
                note=note,
                module_id=module_id,
                cycle_id=cycle_id,
            )
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        serializer = SpecificationSerializer(result.specification)
        return Response(
            {
                "specification": serializer.data,
                "plan_summary": result.plan_summary,
                "task_summary": result.task_summary,
                "created_task_ids": result.created_task_ids or [],
            }
        )


class ImplementationPlanViewSet(BaseViewSet):
    """Handle implementation plan operations."""
    model = ImplementationPlan
    serializer_class = ImplementationPlanSerializer

    def get_queryset(self):
        return (
            super()
            .get_queryset()
            .filter(
                workspace=self.request.workspace,
                project=self.request.project,
            )
            .select_related("specification")
        )

    def retrieve(self, request, *args, **kwargs):
        """Get implementation plan by specification ID."""
        specification_id = kwargs.get("specification_id")
        if specification_id:
            plan = self.get_queryset().filter(specification_id=specification_id).first()
            if not plan:
                return Response(status=status.HTTP_404_NOT_FOUND)
            serializer = self.get_serializer(plan)
            return Response(serializer.data)
        return super().retrieve(request, *args, **kwargs)


class TaskBreakdownViewSet(BaseViewSet):
    """Handle task breakdown operations."""
    model = TaskBreakdown
    serializer_class = TaskBreakdownSerializer

    def get_queryset(self):
        return (
            super()
            .get_queryset()
            .filter(
                workspace=self.request.workspace,
                project=self.request.project,
            )
            .select_related("plan", "issue")
        )

    def list(self, request, *args, **kwargs):
        """Get tasks by plan ID."""
        plan_id = kwargs.get("plan_id")
        if plan_id:
            tasks = self.get_queryset().filter(plan_id=plan_id)
            serializer = self.get_serializer(tasks, many=True)
            return Response(serializer.data)
        return super().list(request, *args, **kwargs)
