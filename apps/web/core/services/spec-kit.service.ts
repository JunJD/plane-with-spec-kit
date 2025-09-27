import { API_BASE_URL } from "@plane/constants";

import { APIService } from "@/services/api.service";

export type TSpecificationPayload = {
  issue: string;
  user_story: string;
  acceptance_criteria: string[];
  functional_requirements: string[];
  key_entities: string[];
  spec_template_version?: string;
  status?: string;
  module?: string | null;
  target_cycle?: string | null;
};

export type TImplementationPlanPayload = {
  specification: string;
  tech_stack?: Record<string, unknown>;
  architecture_design?: string;
  technical_decisions?: Record<string, unknown>;
  implementation_phases?: string[];
  plan_template_version?: string;
  status?: string;
  target_cycle?: string | null;
};

export type TTaskBreakdownPayload = {
  plan: string;
  issue: string;
  task_dependencies?: string[];
  parallel_executable?: boolean;
  estimated_effort?: number;
  task_category?: string;
  status?: string;
};

export type TWorkflowSummary = {
  specification: any;
  plan_summary: {
    id: string;
    status: string;
    target_cycle_id: string | null;
  } | null;
  task_summary: {
    total: number;
    by_status: Record<string, number>;
  } | null;
  created_task_ids: string[];
};

export type TWorkflowHistoryEntry = {
  id: string;
  specification: string;
  from_step: string;
  to_step: string;
  note: string;
  changed_by: string | null;
  changed_by_detail: {
    id: string;
    display_name: string;
    email: string;
  } | null;
  created_at: string;
};

export type TWorkflowStateResponse = {
  specification: any;
  allowed_transitions: string[];
  history: TWorkflowHistoryEntry[];
};

export class SpecKitService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async getSpecification(workspaceSlug: string, projectId: string, issueId: string) {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/specification/`)
      .then((response) => response?.data)
      .catch((error) => {
        if (error?.response?.status === 404) return null;
        throw error?.response?.data;
      });
  }

  async upsertSpecification(
    workspaceSlug: string,
    projectId: string,
    issueId: string,
    payload: TSpecificationPayload
  ) {
    const hasExisting = await this.getSpecification(workspaceSlug, projectId, issueId);

    if (hasExisting) {
      return this.put(
        `/api/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/specification/`,
        payload
      )
        .then((response) => response?.data)
        .catch((error) => {
          throw error?.response?.data;
        });
    }

    return this.post(
      `/api/workspaces/${workspaceSlug}/projects/${projectId}/issues/${issueId}/specification/`,
      payload
    )
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async getImplementationPlan(workspaceSlug: string, projectId: string, specificationId: string) {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/${specificationId}/plan/`)
      .then((response) => response?.data)
      .catch((error) => {
        if (error?.response?.status === 404) return null;
        throw error?.response?.data;
      });
  }

  async upsertImplementationPlan(
    workspaceSlug: string,
    projectId: string,
    specificationId: string,
    payload: TImplementationPlanPayload
  ) {
    const existing = await this.getImplementationPlan(workspaceSlug, projectId, specificationId);

    if (existing) {
      return this.put(
        `/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/${specificationId}/plan/`,
        payload
      )
        .then((response) => response?.data)
        .catch((error) => {
          throw error?.response?.data;
        });
    }

    return this.post(
      `/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/${specificationId}/plan/`,
      payload
    )
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async getTasks(workspaceSlug: string, projectId: string, planId: string) {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/plans/${planId}/tasks/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async createTask(workspaceSlug: string, projectId: string, planId: string, payload: TTaskBreakdownPayload) {
    return this.post(`/api/workspaces/${workspaceSlug}/projects/${projectId}/plans/${planId}/tasks/`, payload)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async getWorkflowState(
    workspaceSlug: string,
    projectId: string,
    specificationId: string
  ): Promise<TWorkflowStateResponse> {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/${specificationId}/workflow/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async advanceWorkflow(
    workspaceSlug: string,
    projectId: string,
    specificationId: string,
    payload: {
      to_step: string;
      note?: string;
      module?: string | null;
      target_cycle?: string | null;
    }
  ): Promise<TWorkflowSummary> {
    return this.post(
      `/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/${specificationId}/workflow/`,
      payload
    )
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async getSpecifications(workspaceSlug: string, projectId: string) {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/specifications/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }
}

export const specKitService = new SpecKitService();




