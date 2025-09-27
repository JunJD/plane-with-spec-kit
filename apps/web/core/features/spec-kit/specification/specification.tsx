"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Input, TextArea } from "@plane/ui";
import useDebounce from "@/hooks/use-debounce";
import { specKitService, type TSpecificationPayload } from "@/services/spec-kit.service";

type TSpecKitSpecificationProps = {
  workspaceSlug: string;
  projectId: string;
  issueId: string;
};

type TSpecificationState = {
  user_story: string;
  acceptance_criteria: string[];
  functional_requirements: string[];
  key_entities: string[];
  status: string;
  spec_template_version: string;
};

const defaultState: TSpecificationState = {
  user_story: "",
  acceptance_criteria: [""],
  functional_requirements: [""],
  key_entities: [""],
  status: "draft",
  spec_template_version: "1.0",
};

export const SpecKitSpecification = ({ workspaceSlug, projectId, issueId }: TSpecKitSpecificationProps) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [specification, setSpecification] = useState<TSpecificationState>(defaultState);
  const [specificationId, setSpecificationId] = useState<string | null>(null);

  const debouncedSpecification = useDebounce(specification, 800);

  const fetchSpecification = useCallback(async () => {
    if (!workspaceSlug || !projectId || !issueId) return;
    setLoading(true);
    try {
      const response = await specKitService.getSpecification(workspaceSlug, projectId, issueId);
      if (response) {
        setSpecification({
          user_story: response.user_story ?? "",
          acceptance_criteria: response.acceptance_criteria?.length ? response.acceptance_criteria : [""],
          functional_requirements: response.functional_requirements?.length
            ? response.functional_requirements
            : [""],
          key_entities: response.key_entities?.length ? response.key_entities : [""],
          status: response.status ?? "draft",
          spec_template_version: response.spec_template_version ?? "1.0",
        });
        setSpecificationId(response.id);
      } else {
        setSpecification(defaultState);
        setSpecificationId(null);
      }
    } catch (error) {
      console.error("Failed to load specification", error);
    } finally {
      setLoading(false);
    }
  }, [workspaceSlug, projectId, issueId]);

  useEffect(() => {
    fetchSpecification();
  }, [fetchSpecification]);

  const handleSave = useCallback(
    async (payload: TSpecificationPayload) => {
      try {
        setSaving(true);
        const data = await specKitService.upsertSpecification(workspaceSlug, projectId, issueId, payload);
        setSpecificationId(data.id);
      } catch (error) {
        console.error("Failed to save specification", error);
      } finally {
        setSaving(false);
      }
    },
    [workspaceSlug, projectId, issueId]
  );

  useEffect(() => {
    if (loading) return;
    const payload: TSpecificationPayload = {
      issue: issueId,
      user_story: debouncedSpecification.user_story,
      acceptance_criteria: debouncedSpecification.acceptance_criteria.filter((item) => item.trim().length > 0),
      functional_requirements: debouncedSpecification.functional_requirements.filter((item) => item.trim().length > 0),
      key_entities: debouncedSpecification.key_entities.filter((item) => item.trim().length > 0),
      status: debouncedSpecification.status,
      spec_template_version: debouncedSpecification.spec_template_version,
    };
    handleSave(payload);
  }, [debouncedSpecification, handleSave, issueId, loading]);

  const updateArrayField = useCallback(
    (key: "acceptance_criteria" | "functional_requirements" | "key_entities", index: number, value: string) => {
      setSpecification((prev) => {
        const entries = [...prev[key]];
        entries[index] = value;
        return {
          ...prev,
          [key]: entries,
        };
      });
    },
    []
  );

  const addArrayItem = useCallback((key: "acceptance_criteria" | "functional_requirements" | "key_entities") => {
    setSpecification((prev) => ({
      ...prev,
      [key]: [...prev[key], ""],
    }));
  }, []);

  const removeArrayItem = useCallback(
    (key: "acceptance_criteria" | "functional_requirements" | "key_entities", index: number) => {
      setSpecification((prev) => ({
        ...prev,
        [key]: prev[key].filter((_, idx) => idx !== index),
      }));
    },
    []
  );

  const renderList = useCallback(
      (
        key: "acceptance_criteria" | "functional_requirements" | "key_entities",
        label: string,
        placeholder: string
      ) => (
        <div className="flex flex-col gap-2 rounded-md border border-custom-border-200 bg-custom-background-80 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-custom-text">{label}</h3>
            <Button variant='primary' size='sm' onClick={() => addArrayItem(key)}>
              新增
            </Button>
          </div>
          <div className="flex flex-col gap-3">
            {specification[key].map((value, index) => (
              <div key={index} className="flex items-start gap-2">
                <TextArea
                  value={value}
                  placeholder={placeholder}
                  onChange={(event) => updateArrayField(key, index, event.target.value)}
                  className="min-h-[80px] flex-1"
                />
                {specification[key].length > 1 && (
                  <Button variant='danger' size='sm' onClick={() => removeArrayItem(key, index)}>
                    -
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      ),
    [addArrayItem, removeArrayItem, specification, updateArrayField],
  );

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-custom-text">功能规范</h2>
          <p className="text-sm text-custom-text-200">围绕用户故事和业务需求，定义清晰的功能范围。</p>
        </div>
        {saving && <span className="text-sm text-custom-text-200">自动保存中...</span>}
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-sm text-custom-text-200">加载中...</div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-custom-text">用户故事</label>
            <TextArea
              value={specification.user_story}
              placeholder="例如：作为一名注册用户，我希望..."
              className="min-h-[120px]"
              onChange={(event) => setSpecification((prev) => ({ ...prev, user_story: event.target.value }))}
            />
          </div>

          {renderList("acceptance_criteria", "验收标准", "验收标准描述...")}
          {renderList("functional_requirements", "功能需求", "功能需求描述...")}
          {renderList("key_entities", "核心实体", "实体名称或字段...")}

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-custom-text">状态</label>
              <Input
                value={specification.status}
                onChange={(event) => setSpecification((prev) => ({ ...prev, status: event.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-custom-text">模板版本</label>
              <Input
                value={specification.spec_template_version}
                onChange={(event) =>
                  setSpecification((prev) => ({ ...prev, spec_template_version: event.target.value }))
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

