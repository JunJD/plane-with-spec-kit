"use client";

import type { TWorkflowHistoryEntry } from "@/services/spec-kit.service";

interface Props {
  history: TWorkflowHistoryEntry[];
}

export const WorkflowTimeline = ({ history }: Props) => {
  if (!history?.length) {
    return <div className="text-xs text-custom-text-200">暂无历史记录</div>;
  }

  return (
    <div className="space-y-3">
      {history.map((entry) => (
        <div key={entry.id} className="rounded-md border border-custom-border-200 bg-custom-background-100 p-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-custom-text">
              {entry.from_step} → {entry.to_step}
            </div>
            <span className="text-xs text-custom-text-200">{new Date(entry.created_at).toLocaleString()}</span>
          </div>
          {entry.changed_by_detail && (
            <div className="mt-1 text-xs text-custom-text-200">
              操作人：{entry.changed_by_detail.display_name} ({entry.changed_by_detail.email})
            </div>
          )}
          {entry.note && <div className="mt-2 text-sm text-custom-text">备注：{entry.note}</div>}
        </div>
      ))}
    </div>
  );
};
