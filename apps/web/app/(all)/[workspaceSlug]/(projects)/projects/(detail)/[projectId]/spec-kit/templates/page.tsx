"use client";

import { useState } from "react";
import { Plus, FileText, Settings, Copy } from "lucide-react";
import { Button } from "@plane/ui";

// 模拟模板数据
const mockTemplates = [
  {
    id: 1,
    name: "Web应用功能规范模板",
    description: "适用于Web应用功能开发的标准规范模板",
    type: "specification",
    usage_count: 12,
    created_at: "2024-01-10",
    sections: ["用户故事", "验收标准", "功能需求", "关键实体", "API设计"],
  },
  {
    id: 2,
    name: "移动端功能规范模板",
    description: "专为移动应用设计的功能规范模板",
    type: "specification",
    usage_count: 8,
    created_at: "2024-01-15",
    sections: ["用户故事", "验收标准", "UI/UX要求", "性能要求", "兼容性"],
  },
  {
    id: 3,
    name: "前后端分离实现计划模板",
    description: "前后端分离架构的标准实现计划模板",
    type: "plan",
    usage_count: 15,
    created_at: "2024-01-05",
    sections: ["技术栈选择", "架构设计", "API设计", "数据库设计", "部署方案"],
  },
  {
    id: 4,
    name: "微服务实现计划模板",
    description: "微服务架构项目的实现计划模板",
    type: "plan",
    usage_count: 6,
    created_at: "2024-01-20",
    sections: ["服务拆分", "服务通信", "数据一致性", "监控日志", "容器化"],
  },
];

const TemplatesPage = () => {
  const [templates] = useState(mockTemplates);
  const [activeTab, setActiveTab] = useState<"specification" | "plan">("specification");

  const filteredTemplates = templates.filter(template => template.type === activeTab);

  const getTypeLabel = (type: string) => type === "specification" ? "规范模板" : "计划模板";

  const TemplateCard = ({ template }: { template: any }) => (
    <div className="border border-custom-border-200 rounded-lg p-4 bg-custom-background-100 hover:bg-custom-background-80 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-medium text-custom-text-100 mb-1">{template.name}</h3>
          <p className="text-sm text-custom-text-300 mb-2">{template.description}</p>
          <div className="flex items-center gap-4 text-xs text-custom-text-300">
            <span>{getTypeLabel(template.type)}</span>
            <span>使用 {template.usage_count} 次</span>
            <span>{template.created_at}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <Button variant="outline-danger" size="sm">
            <Copy className="h-3 w-3 mr-1" />
            复制
          </Button>
          <Button variant="outline-danger" size="sm">
            <Settings className="h-3 w-3 mr-1" />
            编辑
          </Button>
        </div>
      </div>

      <div className="border-t border-custom-border-200 pt-3">
        <p className="text-xs text-custom-text-300 mb-2">包含部分：</p>
        <div className="flex flex-wrap gap-1">
          {template.sections.map((section: string, index: number) => (
            <span
              key={index}
              className="px-2 py-1 bg-custom-background-80 text-xs text-custom-text-300 rounded"
            >
              {section}
            </span>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full w-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-custom-text-100">模板管理</h1>
            <p className="mt-1 text-sm text-custom-text-300">
              管理规范和计划模板，提高团队协作效率
            </p>
          </div>
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            创建模板
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Tabs */}
        <div className="flex items-center gap-1 mb-6 border-b border-custom-border-200">
          <button
            onClick={() => setActiveTab("specification")}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "specification"
                ? "text-custom-text-100 border-b-2 border-blue-500"
                : "text-custom-text-300 hover:text-custom-text-100"
            }`}
          >
            规范模板 ({templates.filter(t => t.type === "specification").length})
          </button>
          <button
            onClick={() => setActiveTab("plan")}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "plan"
                ? "text-custom-text-100 border-b-2 border-blue-500"
                : "text-custom-text-300 hover:text-custom-text-100"
            }`}
          >
            计划模板 ({templates.filter(t => t.type === "plan").length})
          </button>
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-custom-text-300 mb-4" />
            <h3 className="text-lg font-medium text-custom-text-100 mb-2">
              还没有{getTypeLabel(activeTab)}
            </h3>
            <p className="text-sm text-custom-text-300 mb-4 max-w-md">
              创建您的第一个{getTypeLabel(activeTab)}，为团队提供标准化的工作流程
            </p>
            <Button variant="primary">
              <Plus className="h-4 w-4 mr-2" />
              创建{getTypeLabel(activeTab)}
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredTemplates.map((template) => (
              <TemplateCard key={template.id} template={template} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TemplatesPage;
