"""Spec Kit domain models."""

from django.conf import settings
from django.db import models

from plane.db.models import Cycle, Issue, Module, ProjectBaseModel


class SpecificationStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    REVIEW = "review", "In Review"
    APPROVED = "approved", "Approved"


class SpecificationWorkflowStep(models.TextChoices):
    CLARIFY = "clarify", "Clarify"
    SPECIFY = "specify", "Specify"
    PLAN = "plan", "Plan"
    BREAKDOWN = "breakdown", "Breakdown"
    IMPLEMENT = "implement", "Implement"


class ImplementationPlanStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    REVIEW = "review", "In Review"
    APPROVED = "approved", "Approved"
    IN_PROGRESS = "in_progress", "In Progress"
    DONE = "done", "Done"


class TaskBreakdownStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    READY = "ready", "Ready"
    IN_PROGRESS = "in_progress", "In Progress"
    BLOCKED = "blocked", "Blocked"
    DONE = "done", "Done"


class Specification(ProjectBaseModel):
    """Structured specification linked to a Plane issue."""

    issue = models.OneToOneField(
        Issue,
        on_delete=models.CASCADE,
        related_name="specification",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="authored_specifications",
        null=True,
        blank=True,
    )
    user_story = models.TextField()
    acceptance_criteria = models.JSONField(default=list, blank=True)
    functional_requirements = models.JSONField(default=list, blank=True)
    key_entities = models.JSONField(default=list, blank=True)
    spec_template_version = models.CharField(max_length=20, default="1.0")
    status = models.CharField(
        max_length=20,
        choices=SpecificationStatus.choices,
        default=SpecificationStatus.DRAFT,
    )
    workflow_step = models.CharField(
        max_length=20,
        choices=SpecificationWorkflowStep.choices,
        default=SpecificationWorkflowStep.CLARIFY,
    )
    module = models.ForeignKey(
        Module,
        on_delete=models.SET_NULL,
        related_name="specifications",
        null=True,
        blank=True,
    )
    target_cycle = models.ForeignKey(
        Cycle,
        on_delete=models.SET_NULL,
        related_name="specifications",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "spec_specifications"
        verbose_name = "Specification"
        verbose_name_plural = "Specifications"

    def get_allowed_transitions(self):
        """Return allowed workflow transitions based on current step."""

        transition_map = {
            SpecificationWorkflowStep.CLARIFY: [SpecificationWorkflowStep.SPECIFY],
            SpecificationWorkflowStep.SPECIFY: [SpecificationWorkflowStep.PLAN, SpecificationWorkflowStep.CLARIFY],
            SpecificationWorkflowStep.PLAN: [SpecificationWorkflowStep.BREAKDOWN, SpecificationWorkflowStep.SPECIFY],
            SpecificationWorkflowStep.BREAKDOWN: [SpecificationWorkflowStep.IMPLEMENT, SpecificationWorkflowStep.PLAN],
            SpecificationWorkflowStep.IMPLEMENT: [SpecificationWorkflowStep.BREAKDOWN],
        }

        return transition_map.get(self.workflow_step, [])


class ImplementationPlan(ProjectBaseModel):
    """Implementation plan derived from a specification."""

    specification = models.OneToOneField(
        Specification,
        on_delete=models.CASCADE,
        related_name="implementation_plan",
    )
    tech_stack = models.JSONField(default=dict, blank=True)
    architecture_design = models.TextField(blank=True)
    technical_decisions = models.JSONField(default=dict, blank=True)
    implementation_phases = models.JSONField(default=list, blank=True)
    plan_template_version = models.CharField(max_length=20, default="1.0")
    status = models.CharField(
        max_length=20,
        choices=ImplementationPlanStatus.choices,
        default=ImplementationPlanStatus.DRAFT,
    )
    target_cycle = models.ForeignKey(
        Cycle,
        on_delete=models.SET_NULL,
        related_name="implementation_plans",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "spec_implementation_plans"
        verbose_name = "Implementation Plan"
        verbose_name_plural = "Implementation Plans"


class TaskBreakdown(ProjectBaseModel):
    """Task breakdown entries linked to Plane issues."""

    CATEGORY_CHOICES = (
        ("setup", "Setup"),
        ("backend", "Backend"),
        ("frontend", "Frontend"),
        ("testing", "Testing"),
        ("deployment", "Deployment"),
        ("documentation", "Documentation"),
        ("other", "Other"),
    )

    plan = models.ForeignKey(
        ImplementationPlan,
        on_delete=models.CASCADE,
        related_name="task_breakdowns",
    )
    issue = models.OneToOneField(
        Issue,
        on_delete=models.CASCADE,
        related_name="task_breakdown",
    )
    task_dependencies = models.JSONField(default=list, blank=True)
    parallel_executable = models.BooleanField(default=False)
    estimated_effort = models.PositiveIntegerField(default=1)
    task_category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default="other",
    )
    status = models.CharField(
        max_length=20,
        choices=TaskBreakdownStatus.choices,
        default=TaskBreakdownStatus.DRAFT,
    )

    class Meta:
        db_table = "spec_task_breakdowns"
        verbose_name = "Task Breakdown"
        verbose_name_plural = "Task Breakdowns"


class SpecificationWorkflowHistory(ProjectBaseModel):
    """Audit trail for specification workflow transitions."""

    specification = models.ForeignKey(
        Specification,
        on_delete=models.CASCADE,
        related_name="workflow_history",
    )
    from_step = models.CharField(
        max_length=20,
        choices=SpecificationWorkflowStep.choices,
    )
    to_step = models.CharField(
        max_length=20,
        choices=SpecificationWorkflowStep.choices,
    )
    note = models.TextField(blank=True)
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="spec_workflow_changes",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "spec_specification_workflow_history"
        verbose_name = "Specification Workflow History"
        verbose_name_plural = "Specification Workflow History"
        ordering = ("-created_at",)

