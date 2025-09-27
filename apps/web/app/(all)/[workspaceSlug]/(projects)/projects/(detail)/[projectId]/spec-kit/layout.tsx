"use client";

import { ReactNode, Suspense } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

const tabs = [
  {
    id: "workflow",
    label: "规范工作流",
    description: "规范驱动开发的完整工作流",
    icon: "🔄",
  },
  {
    id: "specifications",
    label: "规范库",
    description: "管理所有功能规范文档",
    icon: "📋",
  },
  {
    id: "plans",
    label: "实现计划",
    description: "技术实现计划和架构设计",
    icon: "🎯",
  },
  {
    id: "tasks",
    label: "任务分解",
    description: "从计划到具体开发任务",
    icon: "✅",
  },
  {
    id: "templates",
    label: "模板库",
    description: "规范和计划模板管理",
    icon: "📄",
  },
];

const SpecKitLayout = ({ children }: { children: ReactNode }) => {
  const { workspaceSlug, projectId } = useParams();
  const pathname = usePathname();

  return (
    <div className="flex h-full overflow-hidden">
      <aside className="w-64 shrink-0 border-r border-custom-border-200 bg-custom-background-100">
        <div className="flex flex-col gap-4 p-4">
          <div>
            <h2 className="text-lg font-semibold text-custom-text-100">Spec Kit</h2>
            <p className="text-sm text-custom-text-300">规范驱动开发工作流</p>
          </div>

          <nav className="flex flex-col gap-1">
            {tabs.map((tab) => {
              const href = `/${workspaceSlug}/projects/${projectId}/spec-kit/${tab.id}`;
              const isActive = pathname?.startsWith(href);

              return (
                <Link
                  key={tab.id}
                  href={href}
                  className={`group rounded-md px-3 py-3 transition-colors ${
                    isActive
                      ? "bg-custom-background-80 text-custom-text-100"
                      : "text-custom-text-200 hover:bg-custom-background-80 hover:text-custom-text-100"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg">{tab.icon}</span>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-medium">{tab.label}</span>
                      <span className="text-xs text-custom-text-300 group-hover:text-custom-text-200">
                        {tab.description}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="flex h-full flex-1 flex-col overflow-hidden">
        <Suspense fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-custom-text-200">
            加载中...
          </div>
        }>
          {children}
        </Suspense>
      </div>
    </div>
  );
};

export default SpecKitLayout;
