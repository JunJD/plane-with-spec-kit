"""Spec Kit focused wrapper around ag-ui Python SDK."""

from __future__ import annotations

from typing import Any, Dict, List

from ag_ui.core import Message, RunAgentInput


class SpecAgentClient:
    """High level helper for generating specifications, plans, and tasks."""

    def __init__(self, agent_id: str | None = None):
        self.agent_id = agent_id or "spec-kit-agent"

    async def _execute(self, system_prompt: str, user_prompt: str) -> Any:
        messages = [
            Message(role="system", content=system_prompt),
            Message(role="user", content=user_prompt),
        ]
        run_input = RunAgentInput(agent_id=self.agent_id, messages=messages)
        response = await run_input.execute()
        return response.result or {}

    async def generate_specification(self, title: str, description: str, notes: str | None = None) -> Dict[str, Any]:
        prompt = f"Title: {title}\nDescription: {description}\nNotes: {notes or ''}"
        system_prompt = "You are a software specification assistant. Produce JSON fields for user_story, acceptance_criteria, functional_requirements, key_entities, status, spec_template_version."
        result = await self._execute(system_prompt, prompt)
        return result if isinstance(result, dict) else {}

    async def generate_plan(self, specification: Any, notes: str | None = None) -> Dict[str, Any]:
        prompt = f"Specification: {specification}\nNotes: {notes or ''}"
        system_prompt = "You are an implementation planning assistant. Provide fields for tech_stack, architecture_design, technical_decisions, implementation_phases, status, plan_template_version."
        result = await self._execute(system_prompt, prompt)
        return result if isinstance(result, dict) else {}

    async def generate_tasks(self, specification: Any, plan: Any, notes: str | None = None) -> List[Dict[str, Any]]:
        prompt = f"Specification: {specification}\nPlan: {plan}\nNotes: {notes or ''}"
        system_prompt = "You are a task breakdown assistant. Return a list of task objects with fields issue, task_dependencies, parallel_executable, estimated_effort, task_category, status."
        result = await self._execute(system_prompt, prompt)
        if isinstance(result, dict):
            return result.get("tasks", [])
        if isinstance(result, list):
            return result
        return []

