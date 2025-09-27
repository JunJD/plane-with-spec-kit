"""Seed Spec Kit demo data for a tourism trip planner project."""

from __future__ import annotations

import random
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from plane.db.models import (
    Cycle,
    CycleIssue,
    Issue,
    IssueRelation,
    Module,
    ModuleIssue,
    Project,
    Specification,
    SpecificationWorkflowStep,
    ImplementationPlan,
    ImplementationPlanStatus,
    TaskBreakdown,
    TaskBreakdownStatus,
    User,
)
from plane.spec_kit.domain.services.workflow import transition_specification

TRIP_TOPICS = [
    "行程规划",
    "酒店预订",
    "景点推荐",
    "交通路线",
    "餐饮安排",
]

if not hasattr(BaseCommand, "visibility"):
    BaseCommand.visibility = "introduction"  # type: ignore[attr-defined]


class Command(BaseCommand):
    help = "Seed demo Spec Kit data for a tourism planning project"

    def add_arguments(self, parser):
        parser.add_argument("project_id", type=str, help="Project UUID for seeding demo data")
        parser.add_argument("--clear", action="store_true", help="Remove previously seeded demo data before seeding")
        parser.add_argument("--issue-count", type=int, default=5, help="Number of sample issues to create")
        parser.add_argument("--owner-email", type=str, help="Email of user to own created entities")

    def handle(self, *args, **options):
        project_id = options["project_id"]
        issue_count = options["issue_count"]
        owner_email = options.get("owner_email")
        clear_existing = options["clear"]

        project = Project.objects.filter(id=project_id).first()
        if not project:
            raise CommandError("Project not found - please provide a valid project UUID")

        owner = None
        if owner_email:
            owner = User.objects.filter(email=owner_email).first()
            if not owner:
                self.stdout.write(self.style.WARNING("Owner email not found, defaulting to project lead."))

        if owner is None:
            owner = project.project_lead or project.default_assignee

        if owner is None:
            owner = project.workspace.workspace_member.first().member  # type: ignore[attr-defined]

        if owner is None:
            raise CommandError("Could not resolve a user to own demo entities.")

        if clear_existing:
            self.stdout.write("Removing previous Spec Kit demo data...")
            self._clear_previous(project)

        self.stdout.write("Creating modules and cycles...")
        module = self._create_module(project, owner)
        discovery_cycle, planning_cycle = self._create_cycles(project, owner)

        project.default_assignee = owner
        project.save(update_fields=["default_assignee"])

        self.stdout.write(f"Creating {issue_count} issues, specifications, plans, and tasks...")
        for idx in range(issue_count):
            topic = TRIP_TOPICS[idx % len(TRIP_TOPICS)]
            issue = self._create_issue(project, owner, topic, idx)
            self._attach_issue_to_module(issue, module)

            specification = self._create_specification(issue, owner)
            specification.module = module
            specification.target_cycle = discovery_cycle if idx % 2 == 0 else planning_cycle
            specification.save(update_fields=["module", "target_cycle", "updated_at"])

            # Progress through the workflow: clarify -> specify -> plan -> breakdown
            transition_specification(specification, SpecificationWorkflowStep.SPECIFY, owner)
            transition_specification(
                specification,
                SpecificationWorkflowStep.PLAN,
                owner,
                note="规范已确认，生成初步实现计划",
            )
            transition_specification(
                specification,
                SpecificationWorkflowStep.BREAKDOWN,
                owner,
                note="计划评审通过，拆分开发任务",
            )

            # Promote one of them to implement to show cycle linkage
            if idx == 0:
                transition_specification(
                    specification,
                    SpecificationWorkflowStep.IMPLEMENT,
                    owner,
                    note="示例：进入实施阶段",
                    cycle_id=str(planning_cycle.id),
                )

        self.stdout.write(self.style.SUCCESS("Spec Kit demo data seeded successfully!"))

    # ---------------------------------------------------------------------
    # Helpers
    # ---------------------------------------------------------------------

    def _clear_previous(self, project: Project):
        specification_ids = list(
            Specification.objects.filter(project=project).values_list("id", flat=True)
        )
        ImplementationPlan.objects.filter(specification_id__in=specification_ids).delete()
        TaskBreakdown.objects.filter(plan__specification_id__in=specification_ids).delete()
        Specification.objects.filter(project=project).delete()

    def _create_module(self, project: Project, owner: User) -> Module:
        module, _ = Module.objects.get_or_create(
            project=project,
            name="旅游规划系统",
            defaults={
                "workspace": project.workspace,
                "lead": owner,
                "status": "planned",
                "description": "旅游计划生成网站的核心模块，涵盖路线、酒店和景点推荐。",
            },
        )
        return module

    def _create_cycles(self, project: Project, owner: User) -> tuple[Cycle, Cycle]:
        now = timezone.now()
        discovery_cycle, _ = Cycle.objects.get_or_create(
            project=project,
            name="旅游需求调研",
            defaults={
                "workspace": project.workspace,
                "owned_by": owner,
                "start_date": now,
                "end_date": now + timedelta(days=7),
                "description": "收集用户出行需求、偏好和预算的调研周期。",
            },
        )
        planning_cycle, _ = Cycle.objects.get_or_create(
            project=project,
            name="旅游计划设计",
            defaults={
                "workspace": project.workspace,
                "owned_by": owner,
                "start_date": now + timedelta(days=7),
                "end_date": now + timedelta(days=14),
                "description": "根据需求生成旅游路线、酒店、交通等方案的规划周期。",
            },
        )
        return discovery_cycle, planning_cycle

    def _create_issue(self, project: Project, owner: User, topic: str, idx: int) -> Issue:
        issue = Issue.objects.create(
            project=project,
            workspace=project.workspace,
            name=f"旅游项目需求 - {topic}",
            description={"json": {}},
            description_html=f"<p>关于{topic}的需求描述。示例编号 {idx + 1}。</p>",
            priority=random.choice(["high", "medium", "low"]),
            created_by=owner,
        )
        return issue

    def _attach_issue_to_module(self, issue: Issue, module: Module):
        ModuleIssue.objects.get_or_create(
            issue=issue,
            module=module,
            defaults={
                "project": module.project,
                "workspace": module.workspace,
            },
        )

    def _create_specification(self, issue: Issue, owner: User) -> Specification:
        specification = Specification.objects.create(
            issue=issue,
            project=issue.project,
            workspace=issue.workspace,
            author=owner,
            user_story="作为旅行者，我希望获得个性化的旅游计划，以便节省时间并享受旅程。",
            acceptance_criteria=[
                "支持输入出发城市、预算、出行天数",
                "生成日程表包含交通、酒店和餐饮推荐",
                "提供可下载的 PDF 旅行计划",
            ],
            functional_requirements=[
                "集成第三方景点及天气 API",
                "根据用户偏好调整推荐算法",
                "支持多语言界面切换",
            ],
            key_entities=["用户偏好", "景点推荐", "酒店推荐", "行程日程"],
        )

        # Pre-create implementation plan & tasks for better demo visibility
        plan = ImplementationPlan.objects.create(
            specification=specification,
            project=issue.project,
            workspace=issue.workspace,
            status=ImplementationPlanStatus.DRAFT,
            architecture_design="微服务架构，包含推荐服务、行程服务和用户偏好服务。",
            technical_decisions={
                "语言": "TypeScript + Python",
                "前端框架": "Next.js",
                "后端框架": "FastAPI",
            },
            implementation_phases=["需求调研", "计划设计", "系统实现", "上线部署"],
        )

        # Create initial task breakdowns for demo
        for category, title in [
            ("backend", "设计推荐服务 API"),
            ("frontend", "构建行程规划界面"),
            ("testing", "编写行程生成自动化测试"),
        ]:
            TaskBreakdown.objects.get_or_create(
                plan=plan,
                project=issue.project,
                workspace=issue.workspace,
                issue=Issue.objects.create(
                    project=issue.project,
                    workspace=issue.workspace,
                    name=f"任务 - {title}",
                    description={"json": {}},
                    description_html=f"<p>{title} 的详细说明。</p>",
                    created_by=owner,
                ),
                defaults={
                    "task_category": category,
                    "status": TaskBreakdownStatus.DRAFT,
                },
            )

        return specification
