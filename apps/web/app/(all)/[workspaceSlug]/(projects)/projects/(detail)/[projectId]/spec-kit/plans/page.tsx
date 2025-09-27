"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Plus, FileText, Settings, Zap, Code, Database, Server, Smartphone } from "lucide-react";
import { Button } from "@plane/ui";


// 模拟实现计划数据
const mockPlans = [
  {
    id: 1,
    title: "用户认证系统实现计划",
    specification: "用户认证系统功能规范",
    status: "已完成",
    created_at: "2024-01-15",
    tech_stack: {
      frontend: ["React", "TypeScript", "Tailwind CSS"],
      backend: ["Node.js", "Express", "JWT"],
      database: ["PostgreSQL", "Redis"],
      deployment: ["Docker", "AWS"],
    },
    architecture: "前后端分离，JWT认证，Redis缓存",
    phases: [
      { name: "数据库设计", status: "completed", duration: "1天" },
      { name: "API开发", status: "completed", duration: "3天" },
      { name: "前端实现", status: "in_progress", duration: "2天" },
      { name: "测试集成", status: "pending", duration: "1天" },
    ],
    estimated_effort: "7天",
  },
  {
    id: 2,
    title: "商品管理模块实现计划",
    specification: "商品管理功能规范",
    status: "进行中",
    created_at: "2024-01-20",
    tech_stack: {
      frontend: ["Vue.js", "Element Plus"],
      backend: ["Python", "FastAPI"],
      database: ["MongoDB"],
      deployment: ["Kubernetes"],
    },
    architecture: "微服务架构，事件驱动，CQRS模式",
    phases: [
      { name: "架构设计", status: "completed", duration: "2天" },
      { name: "服务开发", status: "in_progress", duration: "5天" },
      { name: "前端开发", status: "pending", duration: "3天" },
      { name: "集成测试", status: "pending", duration: "2天" },
    ],
    estimated_effort: "12天",
  },
];

const PlansPage = () => {
  const { workspaceSlug, projectId } = useParams();
  const [plans] = useState(mockPlans);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "已完成":
        return "bg-green-100 text-green-800";
      case "进行中":
        return "bg-blue-100 text-blue-800";
      case "计划中":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPhaseStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500";
      case "in_progress":
        return "bg-blue-500";
      default:
        return "bg-gray-300";
    }
  };

  const getTechIcon = (category: string) => {
    switch (category) {
      case "frontend":
        return <Smartphone className="h-4 w-4" />;
      case "backend":
        return <Server className="h-4 w-4" />;
      case "database":
        return <Database className="h-4 w-4" />;
      case "deployment":
        return <Code className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-custom-text-100">实现计划</h1>
            <p className="mt-1 text-sm text-custom-text-300">
              技术实现计划和架构设计文档
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline-primary" size="sm">
              <Zap className="h-4 w-4 mr-2" />
              从规范生成
            </Button>
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              创建计划
            </Button>
          </div>
        </div>
      </div>

      <div className="flex h-full">
        {/* 左侧：计划列表 */}
        <div className="w-1/2 border-r border-custom-border-200 bg-custom-background-100 p-6">
          <div className="space-y-4">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`cursor-pointer rounded-lg border p-4 transition-all hover:shadow-sm ${
                  selectedPlan?.id === plan.id
                    ? "border-blue-300 bg-blue-50 ring-2 ring-blue-500"
                    : "border-custom-border-200 bg-custom-background-100 hover:bg-custom-background-80"
                }`}
                onClick={() => setSelectedPlan(plan)}
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-medium text-custom-text-100">{plan.title}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(plan.status)}`}>
                    {plan.status}
                  </span>
                </div>

                <p className="text-sm text-custom-text-300 mb-3">
                  基于规范：{plan.specification}
                </p>

                <div className="flex items-center justify-between text-xs text-custom-text-300">
                  <span>{plan.created_at}</span>
                  <span>预计 {plan.estimated_effort}</span>
                </div>

                {/* 进度条 */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-custom-text-300 mb-1">
                    <span>实施进度</span>
                    <span>{plan.phases.filter(p => p.status === 'completed').length}/{plan.phases.length}</span>
                  </div>
                  <div className="w-full bg-custom-background-80 rounded-full h-1.5">
                    <div
                      className="bg-blue-500 h-1.5 rounded-full"
                      style={{
                        width: `${(plan.phases.filter(p => p.status === 'completed').length / plan.phases.length) * 100}%`
                      }}
                     />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 右侧：计划详情 */}
        <div className="flex-1 p-6">
          {selectedPlan ? (
            <div className="space-y-6">
              {/* 计划基本信息 */}
              <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-custom-text-100">{selectedPlan.title}</h2>
                    <p className="text-custom-text-300 mt-1">基于：{selectedPlan.specification}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedPlan.status)}`}>
                    {selectedPlan.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-custom-text-300">创建时间</span>
                    <p className="font-medium text-custom-text-100">{selectedPlan.created_at}</p>
                  </div>
                  <div>
                    <span className="text-custom-text-300">预计工期</span>
                    <p className="font-medium text-custom-text-100">{selectedPlan.estimated_effort}</p>
                  </div>
                </div>
              </div>

              {/* 技术架构 */}
              <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                <h3 className="font-medium text-custom-text-100 mb-4">技术架构</h3>
                <p className="text-sm text-custom-text-300 mb-4">{selectedPlan.architecture}</p>

                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(selectedPlan.tech_stack).map(([category, technologies]) => (
                    <div key={category} className="space-y-2">
                      <div className="flex items-center gap-2">
                        {getTechIcon(category)}
                        <span className="text-sm font-medium text-custom-text-100 capitalize">
                          {category === 'frontend' ? '前端' :
                           category === 'backend' ? '后端' :
                           category === 'database' ? '数据库' : '部署'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(technologies as string[]).map((tech, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-custom-background-80 text-xs text-custom-text-300 rounded"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 实施阶段 */}
              <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                <h3 className="font-medium text-custom-text-100 mb-4">实施阶段</h3>
                <div className="space-y-3">
                  {selectedPlan.phases.map((phase: any, index: number) => (
                    <div key={index} className="flex items-center gap-4 p-3 rounded-lg bg-custom-background-80">
                      <div className={`w-3 h-3 rounded-full ${getPhaseStatusColor(phase.status)}`} />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-custom-text-100">{phase.name}</span>
                          <span className="text-sm text-custom-text-300">{phase.duration}</span>
                        </div>
                        <span className="text-xs text-custom-text-300">
                          {phase.status === 'completed' ? '已完成' :
                           phase.status === 'in_progress' ? '进行中' : '待开始'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex gap-3">
                <Button variant="primary" size="sm">
                  <Zap className="h-4 w-4 mr-2" />
                  生成任务
                </Button>
                <Button variant="outline-primary" size="sm">
                  <FileText className="h-4 w-4 mr-2" />
                  编辑计划
                </Button>
                <Button variant="outline-primary" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  配置
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <FileText className="h-12 w-12 text-custom-text-300 mb-4" />
              <h3 className="text-lg font-medium text-custom-text-100 mb-2">
                选择一个实现计划
              </h3>
              <p className="text-sm text-custom-text-300 max-w-md">
                从左侧列表中选择一个实现计划来查看详细的技术架构和实施阶段
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlansPage;
