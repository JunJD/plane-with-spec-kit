"""Domain services for Spec Kit workflow operations."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Sequence

from django.db import transaction
from django.db.models import Count

from plane.db.models import (
    Cycle,
    CycleIssue,
    ImplementationPlan,
    ImplementationPlanStatus,
    Module,
    ModuleIssue,
    Specification,
    SpecificationWorkflowHistory,
    SpecificationWorkflowStep,
    TaskBreakdown,
    TaskBreakdownStatus,
)


@dataclass(slots=True)
class WorkflowTransitionResult:
    """Result object describing a workflow transition."""

    specification: Specification
    plan_summary: dict | None = None
    task_summary: dict | None = None
    created_task_ids: list[str] | None = None


def ensure_module_association(specification: Specification, module_id: str | None) -> Module | None:
    """Validate and optionally assign the specification to a module."""

    if not module_id:
        return specification.module

    module = Module.objects.filter(
        id=module_id,
        project=specification.project,
        workspace=specification.workspace,
    ).first()
    if not module:
        raise ValueError("Module does not belong to this project")

    if specification.module_id != module.id:
        specification.module = module
        specification.save(update_fields=["module", "updated_at"])

    return module


def ensure_cycle_association(specification: Specification, cycle_id: str | None) -> Cycle | None:
    """Validate and optionally assign the specification to a cycle."""

    if not cycle_id:
        return specification.target_cycle

    cycle = Cycle.objects.filter(
        id=cycle_id,
        project=specification.project,
        workspace=specification.workspace,
    ).first()
    if not cycle:
        raise ValueError("Cycle does not belong to this project")

    if specification.target_cycle_id != cycle.id:
        specification.target_cycle = cycle
        specification.save(update_fields=["target_cycle", "updated_at"])

    return cycle


def ensure_implementation_plan(specification: Specification, user) -> ImplementationPlan:
    """Ensure a specification owns an implementation plan (create if missing)."""

    plan, _ = ImplementationPlan.objects.get_or_create(
        specification=specification,
        defaults={
            "project": specification.project,
            "workspace": specification.workspace,
            "created_by": user,
            "status": ImplementationPlanStatus.DRAFT,
        },
    )

    if specification.target_cycle and plan.target_cycle_id != specification.target_cycle_id:
        plan.target_cycle = specification.target_cycle
        plan.save(update_fields=["target_cycle", "updated_at"])

    return plan


def ensure_task_breakdowns(specification: Specification, user) -> list[str]:
    """Create task breakdown entries for sub-issues of the specification issue."""

    if not hasattr(specification, "implementation_plan"):
        return []

    plan = specification.implementation_plan
    sub_issues = specification.issue.parent_issue.all()

    created_ids: list[str] = []
    for sub_issue in sub_issues:
        task, created = TaskBreakdown.objects.get_or_create(
            plan=plan,
            issue=sub_issue,
            defaults={
                "project": specification.project,
                "workspace": specification.workspace,
                "created_by": user,
                "status": TaskBreakdownStatus.DRAFT,
            },
        )
        if created:
            created_ids.append(str(task.id))

    issue_ids = _spec_issue_ids(specification)
    if specification.module_id:
        _attach_module_to_issues(specification.module, issue_ids)
    if specification.target_cycle_id:
        _attach_cycle_to_issues(specification.target_cycle, issue_ids)

    return created_ids


def transition_specification(
    specification: Specification,
    to_step: str,
    user,
    *,
    note: str | None = None,
    module_id: str | None = None,
    cycle_id: str | None = None,
) -> WorkflowTransitionResult:
    """Perform workflow transition and cascade domain side-effects."""

    if to_step not in SpecificationWorkflowStep.values:
        raise ValueError("Invalid workflow step")

    allowed_steps = specification.get_allowed_transitions()
    if to_step not in allowed_steps:
        raise ValueError("Transition not allowed from current step")

    with transaction.atomic():
        from_step = specification.workflow_step
        specification.workflow_step = to_step
        specification.save(update_fields=["workflow_step", "updated_at"])

        module = ensure_module_association(specification, module_id)
        cycle = ensure_cycle_association(specification, cycle_id)

        SpecificationWorkflowHistory.objects.create(
            specification=specification,
            from_step=from_step,
            to_step=to_step,
            note=note or "",
            project=specification.project,
            workspace=specification.workspace,
            changed_by=user,
        )

        plan: ImplementationPlan | None = None
        created_tasks: list[str] = []

        if to_step in {
            SpecificationWorkflowStep.PLAN,
            SpecificationWorkflowStep.BREAKDOWN,
            SpecificationWorkflowStep.IMPLEMENT,
        }:
            plan = ensure_implementation_plan(specification, user)
            _update_plan_status(plan, to_step)

        if to_step in {SpecificationWorkflowStep.BREAKDOWN, SpecificationWorkflowStep.IMPLEMENT}:
            created_tasks = ensure_task_breakdowns(specification, user)
            if plan:
                _update_task_statuses(plan, to_step)

        if to_step == SpecificationWorkflowStep.IMPLEMENT and cycle:
            _attach_cycle_to_issues(cycle, _spec_issue_ids(specification))
        if module:
            _attach_module_to_issues(module, _spec_issue_ids(specification))

        plan_summary = build_plan_summary(plan)
        task_summary = build_task_summary(plan)

    return WorkflowTransitionResult(
        specification=specification,
        plan_summary=plan_summary,
        task_summary=task_summary,
        created_task_ids=created_tasks,
    )


def build_plan_summary(plan: ImplementationPlan | None) -> dict | None:
    """Return lightweight implementation plan summary."""

    if not plan:
        return None
    return {
        "id": str(plan.id),
        "status": plan.status,
        "target_cycle_id": str(plan.target_cycle_id) if plan.target_cycle_id else None,
    }


def build_task_summary(plan: ImplementationPlan | None) -> dict | None:
    """Return aggregated task breakdown statistics for a plan."""

    if not plan:
        return None

    queryset = plan.task_breakdowns.all()
    total = queryset.count()
    if total == 0:
        return {"total": 0, "by_status": {}}

    status_counts = {
        row["status"]: row["count"]
        for row in queryset.values("status").annotate(count=Count("id"))
    }
    return {"total": total, "by_status": status_counts}


def _spec_issue_ids(specification: Specification) -> Sequence[str]:
    issue_ids = [specification.issue_id]
    issue_ids.extend(specification.issue.parent_issue.values_list("id", flat=True))
    return issue_ids


def _update_plan_status(plan: ImplementationPlan, to_step: str) -> None:
    """Update implementation plan status based on workflow step."""

    desired_status = None
    if to_step == SpecificationWorkflowStep.PLAN:
        desired_status = ImplementationPlanStatus.IN_PROGRESS
    elif to_step == SpecificationWorkflowStep.BREAKDOWN:
        desired_status = ImplementationPlanStatus.APPROVED
    elif to_step == SpecificationWorkflowStep.IMPLEMENT:
        desired_status = ImplementationPlanStatus.IN_PROGRESS

    if desired_status and plan.status != desired_status:
        plan.status = desired_status
        plan.save(update_fields=["status", "updated_at"])


def _update_task_statuses(plan: ImplementationPlan, to_step: str) -> None:
    """Update task breakdown statuses when moving through workflow."""

    if to_step == SpecificationWorkflowStep.BREAKDOWN:
        plan.task_breakdowns.update(status=TaskBreakdownStatus.READY)
    elif to_step == SpecificationWorkflowStep.IMPLEMENT:
        plan.task_breakdowns.update(status=TaskBreakdownStatus.IN_PROGRESS)


def _attach_module_to_issues(module: Module | None, issue_ids: Iterable[str]):
    if not module:
        return

    ModuleIssue.objects.bulk_create(
        [
            ModuleIssue(
                module=module,
                issue_id=issue_id,
                project=module.project,
                workspace=module.workspace,
            )
            for issue_id in issue_ids
        ],
        ignore_conflicts=True,
    )


def _attach_cycle_to_issues(cycle: Cycle | None, issue_ids: Iterable[str]):
    if not cycle:
        return

    existing_ids = set(
        CycleIssue.objects.filter(cycle=cycle, issue_id__in=issue_ids).values_list("issue_id", flat=True)
    )

    CycleIssue.objects.bulk_create(
        [
            CycleIssue(
                cycle=cycle,
                issue_id=issue_id,
                project=cycle.project,
                workspace=cycle.workspace,
            )
            for issue_id in issue_ids
            if issue_id not in existing_ids
        ],
        ignore_conflicts=True,
    )
