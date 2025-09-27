"""Serializers for Spec Kit workflow entities."""

from rest_framework import serializers

from plane.db.models import (
    Cycle,
    ImplementationPlan,
    Issue,
    Module,
    Specification,
    SpecificationWorkflowHistory,
    TaskBreakdown,
)

from .base import BaseSerializer


class SpecificationSerializer(BaseSerializer):
    """Serializer for reading specification records."""

    issue_detail = serializers.SerializerMethodField()
    module_detail = serializers.SerializerMethodField()
    target_cycle_detail = serializers.SerializerMethodField()

    class Meta:
        model = Specification
        fields = [
            "id",
            "project",
            "workspace",
            "issue",
            "author",
            "user_story",
            "acceptance_criteria",
            "functional_requirements",
            "key_entities",
            "spec_template_version",
            "status",
            "workflow_step",
            "module",
            "module_detail",
            "target_cycle",
            "target_cycle_detail",
            "issue_detail",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
        ]
        read_only_fields = fields

    def get_issue_detail(self, obj):
        issue = obj.issue
        return {
            "id": issue.id,
            "name": issue.name,
            "state_id": issue.state_id,
        }

    def get_module_detail(self, obj):
        module = obj.module
        if not module:
            return None
        return {
            "id": module.id,
            "name": module.name,
            "status": module.status,
        }

    def get_target_cycle_detail(self, obj):
        cycle = obj.target_cycle
        if not cycle:
            return None
        return {
            "id": cycle.id,
            "name": cycle.name,
            "start_date": cycle.start_date,
            "end_date": cycle.end_date,
        }


class SpecificationCreateSerializer(BaseSerializer):
    """Serializer for creating/updating specifications."""

    class Meta:
        model = Specification
        fields = [
            "issue",
            "user_story",
            "acceptance_criteria",
            "functional_requirements",
            "key_entities",
            "spec_template_version",
            "status",
            "workflow_step",
            "module",
            "target_cycle",
        ]

    def validate_issue(self, issue):
        project = self.context["project"]

        if issue.project_id != project.id:
            raise serializers.ValidationError("Issue does not belong to this project")

        instance = getattr(self, "instance", None)

        try:
            existing_spec = issue.specification
        except Specification.DoesNotExist:  # type: ignore[attr-defined]
            existing_spec = None

        if existing_spec and (not instance or existing_spec.id != instance.id):
            raise serializers.ValidationError("Specification already exists for issue")

        return issue

    def validate_module(self, module):
        if not module:
            return module

        project = self.context["project"]
        if module.project_id != project.id:
            raise serializers.ValidationError("Module does not belong to this project")
        return module

    def validate_target_cycle(self, cycle):
        if not cycle:
            return cycle

        project = self.context["project"]
        if cycle.project_id != project.id:
            raise serializers.ValidationError("Cycle does not belong to this project")
        return cycle

    def create(self, validated_data):
        project = self.context["project"]
        validated_data["project"] = project
        validated_data["workspace"] = project.workspace
        return super().create(validated_data)

    def update(self, instance, validated_data):
        return super().update(instance, validated_data)


class ImplementationPlanSerializer(BaseSerializer):
    """Serializer for implementation plan records."""

    specification_detail = SpecificationSerializer(source="specification", read_only=True)
    target_cycle_detail = serializers.SerializerMethodField()

    class Meta:
        model = ImplementationPlan
        fields = [
            "id",
            "project",
            "workspace",
            "specification",
            "tech_stack",
            "architecture_design",
            "technical_decisions",
            "implementation_phases",
            "plan_template_version",
            "status",
            "target_cycle",
            "target_cycle_detail",
            "specification_detail",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
        ]
        read_only_fields = [
            "id",
            "project",
            "workspace",
            "specification_detail",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
        ]

    def validate_target_cycle(self, target_cycle):
        if not target_cycle:
            return target_cycle

        project = self.context.get("project")
        if project and target_cycle.project_id != project.id:
            raise serializers.ValidationError("Cycle does not belong to this project")
        return target_cycle

    def get_target_cycle_detail(self, obj):
        plan_cycle = getattr(obj, "target_cycle", None)
        if not plan_cycle:
            spec_cycle = obj.specification.target_cycle if obj.specification else None
            plan_cycle = spec_cycle

        if not plan_cycle:
            return None

        return {
            "id": plan_cycle.id,
            "name": plan_cycle.name,
            "start_date": plan_cycle.start_date,
            "end_date": plan_cycle.end_date,
        }


class SpecificationWorkflowHistorySerializer(BaseSerializer):
    """Serializer for specification workflow history entries."""

    changed_by_detail = serializers.SerializerMethodField()

    class Meta:
        model = SpecificationWorkflowHistory
        fields = [
            "id",
            "specification",
            "from_step",
            "to_step",
            "note",
            "changed_by",
            "changed_by_detail",
            "created_at",
        ]
        read_only_fields = fields

    def get_changed_by_detail(self, obj):
        user = obj.changed_by
        if not user:
            return None
        return {
            "id": user.id,
            "display_name": user.display_name,
            "email": user.email,
        }


class TaskBreakdownSerializer(BaseSerializer):
    """Serializer for task breakdown records."""

    issue_detail = serializers.SerializerMethodField()

    class Meta:
        model = TaskBreakdown
        fields = [
            "id",
            "project",
            "workspace",
            "plan",
            "issue",
            "task_dependencies",
            "parallel_executable",
            "estimated_effort",
            "task_category",
            "status",
            "issue_detail",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
        ]
        read_only_fields = [
            "id",
            "project",
            "workspace",
            "issue_detail",
            "created_at",
            "updated_at",
            "created_by",
            "updated_by",
        ]


