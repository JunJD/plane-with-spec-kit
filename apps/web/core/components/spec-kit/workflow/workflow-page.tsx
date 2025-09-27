"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { Button, Spinner, TextArea } from "@plane/ui";
import { WorkflowTimeline } from "@/components/spec-kit/workflow/workflow-timeline";
import { useCycle } from "@/hooks/store/use-cycle";
import { useModule } from "@/hooks/store/use-module";
import { specKitService, type TWorkflowSummary, type TWorkflowStateResponse } from "@/services/spec-kit.service";

const stepMeta: Record<string, { label: string; description: string }> = {
  clarify: {
    label: "需求澄清",
    description: "梳理业务背景、约束与关键假设，确保上下文无死角。",
  },
  specify: {
    label: "规范编写",
    description: "基于澄清结果生成结构化规范文档，形成验收标准。",
  },
  plan: {
    label: "实现计划",
    description: "设计技术方案、架构与阶段切分，为执行做好准备。",
  },
  breakdown: {
    label: "任务分解",
    description: "把计划拆解成可度量的开发任务，串联依赖关系。",
  },
  implement: {
    label: "执行实施",
    description: "根据计划推进开发、测试与交付，持续跟踪进度。",
  },
};

export const WorkflowPage = () => {
  const { workspaceSlug, projectId } = useParams();

  const { fetchModules, getProjectModuleDetails } = useModule();
  const { fetchAllCycles, getProjectCycleDetails } = useCycle();

  const slug = workspaceSlug?.toString();
  const project = projectId?.toString();

  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [specifications, setSpecifications] = useState<any[]>([]);
  const [selectedSpecId, setSelectedSpecId] = useState<string | null>(null);
  const [state, setState] = useState<TWorkflowStateResponse | null>(null);
  const [summary, setSummary] = useState<TWorkflowSummary | null>(null);
  const [selectedStep, setSelectedStep] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [cycleId, setCycleId] = useState<string | null>(null);

  const currentStep = state?.specification?.workflow_step ?? null;

  const loadData = useCallback(async () => {
    if (!slug || !project) return;
    setLoading(true);
    try {
      // 首先获取所有规范
      const specsResponse = await specKitService.getSpecifications(slug, project);
      setSpecifications(specsResponse || []);

      // 选择第一个规范（如果存在）
      const firstSpec = specsResponse?.[0];
      if (firstSpec) {
        setSelectedSpecId(firstSpec.id);
        // 获取工作流状态
        const response = await specKitService.getWorkflowState(slug, project, firstSpec.id);
        setState(response);
        setSelectedStep(response.allowed_transitions?.[0] ?? null);
        setModuleId(response.specification?.module ?? null);
        setCycleId(response.specification?.target_cycle ?? null);
      }

      await Promise.all([fetchModules(slug, project), fetchAllCycles(slug, project)]);
    } catch (error) {
      console.error("Failed to load workflow", error);
    } finally {
      setLoading(false);
    }
  }, [slug, project, fetchModules, fetchAllCycles]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAdvance = useCallback(async () => {
    if (!slug || !project || !selectedSpecId || !selectedStep) return;
    setAdvancing(true);
    try {
      const payload = {
        to_step: selectedStep,
        note: note || undefined,
        module: moduleId || undefined,
        target_cycle: cycleId || undefined,
      };
      const response = await specKitService.advanceWorkflow(slug, project, selectedSpecId, payload);
      setSummary(response);
      await loadData();
      setNote("");
    } catch (error) {
      console.error("Failed to advance workflow", error);
    } finally {
      setAdvancing(false);
    }
  }, [slug, project, selectedSpecId, selectedStep, note, moduleId, cycleId, loadData]);

  const moduleOptions = useMemo(() => {
    const modules = project ? getProjectModuleDetails(project) : [];
    return modules?.map((module) => ({
      label: module.name,
      value: module.id,
    })) ?? [];
  }, [getProjectModuleDetails, project]);

  const cycleOptions = useMemo(() => {
    const cycles = project ? getProjectCycleDetails(project) : [];
    return cycles?.map((cycle) => ({
      label: cycle.name,
      value: cycle.id,
    })) ?? [];
  }, [getProjectCycleDetails, project]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-custom-text-200">
        <Spinner />
        <span className="ml-2">加载工作流数据...</span>
      </div>
    );
  }

  if (!loading && specifications.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-center">
        <div>
          <h2 className="text-lg font-semibold text-custom-text-200">暂无规范数据</h2>
          <p className="mt-2 text-sm text-custom-text-300">
            请先创建一些规范，或运行演示数据命令：
          </p>
          <code className="mt-2 block rounded bg-custom-background-80 px-3 py-2 text-xs text-custom-text-200">
            python manage.py seed_spec_kit_demo {project}
          </code>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-full max-w-md space-y-4">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-custom-text-200">选择一个规范查看工作流</h2>
            <p className="mt-2 text-sm text-custom-text-300">
              找到 {specifications.length} 个规范，请选择一个查看其工作流状态
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm text-custom-text-200">规范选择</label>
            <select
              className="rounded border border-custom-border-200 bg-custom-background-100 px-3 py-2 text-sm"
              value={selectedSpecId ?? ""}
              onChange={async (event) => {
                const specId = event.target.value;
                if (specId && slug && project) {
                  setSelectedSpecId(specId);
                  setLoading(true);
                  try {
                    const response = await specKitService.getWorkflowState(slug, project, specId);
                    setState(response);
                    setSelectedStep(response.allowed_transitions?.[0] ?? null);
                    setModuleId(response.specification?.module ?? null);
                    setCycleId(response.specification?.target_cycle ?? null);
                  } catch (error) {
                    console.error("Failed to load specification workflow", error);
                  } finally {
                    setLoading(false);
                  }
                }
              }}
            >
              <option value="">选择规范...</option>
              {specifications.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.issue_detail?.name || `规范 ${spec.id.slice(0, 8)}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    );
  }

  const allowedTransitions = state.allowed_transitions ?? [];
  const historyEntries = state.history ?? [];

  return (
    <div className="flex h-full overflow-hidden bg-custom-background-100">
      <aside className="w-72 shrink-0 border-r border-custom-border-200 bg-custom-background-80 p-4">
        <div className="space-y-3">
          {Object.entries(stepMeta).map(([stepKey, meta]) => {
            const isActive = currentStep === stepKey;
            const isNext = selectedStep === stepKey;
            const isAllowed = allowedTransitions.includes(stepKey);

            return (
              <button
                key={stepKey}
                className={`w-full rounded-md border p-3 text-left transition-all ${
                  isActive
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : isNext
                    ? "border-blue-400 bg-blue-100 text-blue-600"
                    : "border-custom-border-200 bg-custom-background-100 text-custom-text"
                } ${isAllowed ? "hover:border-blue-400" : "opacity-60"}`}
                disabled={!isAllowed}
                onClick={() => isAllowed && setSelectedStep(stepKey)}
              >
                <div className="text-sm font-semibold">{meta.label}</div>
                <p className="mt-1 text-xs text-custom-text-200">{meta.description}</p>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold text-custom-text">
              工作流：{state.specification?.issue_detail?.name ?? "规范"}
            </h1>
            <p className="text-sm text-custom-text-200">
              当前步骤：{currentStep ? stepMeta[currentStep]?.label ?? currentStep : "未知"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex min-w-[250px] flex-col gap-1">
              <label className="text-xs text-custom-text-200">规范选择</label>
              <select
                className="rounded border border-custom-border-200 bg-custom-background-100 px-2 py-1 text-sm"
                value={selectedSpecId ?? ""}
                onChange={async (event) => {
                  const specId = event.target.value;
                  if (specId && slug && project) {
                    setSelectedSpecId(specId);
                    setLoading(true);
                    try {
                      const response = await specKitService.getWorkflowState(slug, project, specId);
                      setState(response);
                      setSelectedStep(response.allowed_transitions?.[0] ?? null);
                      setModuleId(response.specification?.module ?? null);
                      setCycleId(response.specification?.target_cycle ?? null);
                    } catch (error) {
                      console.error("Failed to load specification workflow", error);
                    } finally {
                      setLoading(false);
                    }
                  }
                }}
              >
                <option value="">选择规范...</option>
                {specifications.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.issue_detail?.name || `规范 ${spec.id.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex min-w-[200px] flex-col gap-1">
              <label className="text-xs text-custom-text-200">模块</label>
              <select
                className="rounded border border-custom-border-200 bg-custom-background-100 px-2 py-1 text-sm"
                value={moduleId ?? ""}
                onChange={(event) => setModuleId(event.target.value || null)}
              >
                <option value="">未选择模块</option>
                {moduleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex min-w-[200px] flex-col gap-1">
              <label className="text-xs text-custom-text-200">周期</label>
              <select
                className="rounded border border-custom-border-200 bg-custom-background-100 px-2 py-1 text-sm"
                value={cycleId ?? ""}
                onChange={(event) => setCycleId(event.target.value || null)}
              >
                <option value="">未选择周期</option>
                {cycleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <Button variant="primary" size="sm" onClick={handleAdvance} disabled={!selectedStep || advancing}>
              {advancing ? "推进中..." : selectedStep ? `推进到 ${stepMeta[selectedStep]?.label ?? selectedStep}` : "暂无可推进步骤"}
            </Button>
            <Button variant='link-neutral' size="sm" disabled>
              推送任务到周期（待实现）
            </Button>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          <div className="flex w-2/3 flex-col gap-4 overflow-y-auto px-6 py-4">
            <section className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-4">
              <h2 className="text-base font-semibold text-custom-text">步骤说明</h2>
              <p className="mt-2 text-sm text-custom-text-200">
                {selectedStep ? stepMeta[selectedStep]?.description : "请选择一个允许的下一步"}
              </p>
            </section>

            <section className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-4">
              <h2 className="text-base font-semibold text-custom-text">备注</h2>
              <p className="mt-1 text-xs text-custom-text-200">可选，记录推进原因或关键补充信息。</p>
              <TextArea
                className="mt-3 min-h-[120px]"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="例如：规范已评审通过，可以进入计划阶段..."
              />
            </section>

            {summary && (
              <section className="rounded-lg border border-green-200 bg-green-50 p-4">
                <h2 className="text-base font-semibold text-green-700">最新推进结果</h2>
                <p className="mt-1 text-sm text-green-800">规范已更新到最新步骤，相关概览如下：</p>
                <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs font-medium text-green-600">实现计划</div>
                    {summary.plan_summary ? (
                      <ul className="mt-1 space-y-1 text-green-700">
                        <li>ID：{summary.plan_summary.id}</li>
                        <li>状态：{summary.plan_summary.status}</li>
                        <li>周期：{summary.plan_summary.target_cycle_id ?? "未指定"}</li>
                      </ul>
                    ) : (
                      <p className="mt-1 text-green-700">尚未生成计划</p>
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-green-600">任务分解</div>
                    {summary.task_summary ? (
                      <ul className="mt-1 space-y-1 text-green-700">
                        <li>总数：{summary.task_summary.total}</li>
                        {Object.entries(summary.task_summary.by_status).map(([status, count]) => (
                          <li key={status}>
                            {status}：{count}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-green-700">尚未生成任务</p>
                    )}
                  </div>
                </div>
                {summary.created_task_ids.length > 0 && (
                  <div className="mt-3 text-xs text-green-700">
                    新增任务 ID：{summary.created_task_ids.join(", ")}
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="flex w-1/3 flex-col border-l border-custom-border-200 bg-custom-background-80 px-4 py-4">
            <h2 className="mb-3 text-base font-semibold text-custom-text">工作流历史</h2>
            <WorkflowTimeline history={historyEntries} />
          </aside>
        </div>
      </div>
    </div>
  );
};
