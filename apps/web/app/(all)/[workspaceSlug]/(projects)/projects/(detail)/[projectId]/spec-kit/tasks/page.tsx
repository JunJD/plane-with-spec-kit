"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Plus, GitBranch, Clock, User, CheckCircle2, Circle, AlertCircle, Zap } from "lucide-react";
import { Button } from "@plane/ui";

// 模拟任务数据
const mockTasks = [
  {
    id: 1,
    title: "设计用户数据库表结构",
    plan: "用户认证系统实现计划",
    status: "completed",
    priority: "high",
    assignee: "张三",
    estimated_hours: 4,
    actual_hours: 3,
    dependencies: [],
    description: "设计users表、roles表和permissions表的结构",
    created_at: "2024-01-15",
    issue_id: "PROJ-123",
  },
  {
    id: 2,
    title: "实现JWT认证中间件",
    plan: "用户认证系统实现计划",
    status: "in_progress",
    priority: "high",
    assignee: "李四",
    estimated_hours: 6,
    actual_hours: 4,
    dependencies: [1],
    description: "开发JWT token生成、验证和刷新机制",
    created_at: "2024-01-16",
    issue_id: "PROJ-124",
  },
  {
    id: 3,
    title: "开发用户注册API",
    plan: "用户认证系统实现计划",
    status: "pending",
    priority: "medium",
    assignee: "王五",
    estimated_hours: 5,
    actual_hours: 0,
    dependencies: [1, 2],
    description: "实现用户注册接口，包括邮箱验证和密码加密",
    created_at: "2024-01-17",
    issue_id: "PROJ-125",
  },
  {
    id: 4,
    title: "开发登录页面UI",
    plan: "用户认证系统实现计划",
    status: "pending",
    priority: "medium",
    assignee: "赵六",
    estimated_hours: 8,
    actual_hours: 0,
    dependencies: [],
    description: "设计并实现响应式登录页面，包括表单验证",
    created_at: "2024-01-17",
    issue_id: "PROJ-126",
  },
  {
    id: 5,
    title: "集成前后端认证流程",
    plan: "用户认证系统实现计划",
    status: "blocked",
    priority: "high",
    assignee: "孙七",
    estimated_hours: 6,
    actual_hours: 0,
    dependencies: [2, 3, 4],
    description: "连接前端登录表单与后端认证API",
    created_at: "2024-01-18",
    issue_id: "PROJ-127",
  },
];

const TasksPage = () => {
  const { workspaceSlug, projectId } = useParams();
  const [tasks] = useState(mockTasks);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"list" | "kanban" | "dependencies">("list");

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case "in_progress":
        return <Circle className="h-4 w-4 text-blue-600 animate-pulse" />;
      case "blocked":
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Circle className="h-4 w-4 text-custom-text-300" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "blocked":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-100 text-red-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      completed: "已完成",
      in_progress: "进行中",
      pending: "待开始",
      blocked: "被阻塞"
    };
    return labels[status as keyof typeof labels] || status;
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      high: "高优先级",
      medium: "中优先级",
      low: "低优先级"
    };
    return labels[priority as keyof typeof labels] || priority;
  };

  return (
    <div className="h-full w-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-custom-text-100">任务分解</h1>
            <p className="mt-1 text-sm text-custom-text-300">
              从实现计划分解的开发任务
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* 视图切换 */}
            <div className="flex rounded-lg border border-custom-border-200 p-1">
              <button
                onClick={() => setViewMode("list")}
                className={`px-3 py-1 text-sm rounded ${
                  viewMode === "list"
                    ? "bg-custom-background-80 text-custom-text-100"
                    : "text-custom-text-300 hover:text-custom-text-100"
                }`}
              >
                列表
              </button>
              <button
                onClick={() => setViewMode("kanban")}
                className={`px-3 py-1 text-sm rounded ${
                  viewMode === "kanban"
                    ? "bg-custom-background-80 text-custom-text-100"
                    : "text-custom-text-300 hover:text-custom-text-100"
                }`}
              >
                看板
              </button>
              <button
                onClick={() => setViewMode("dependencies")}
                className={`px-3 py-1 text-sm rounded ${
                  viewMode === "dependencies"
                    ? "bg-custom-background-80 text-custom-text-100"
                    : "text-custom-text-300 hover:text-custom-text-100"
                }`}
              >
                依赖
              </button>
            </div>

            <Button variant='outline-danger' size="sm">
              <Zap className="h-4 w-4 mr-2" />
              从计划生成
            </Button>
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              创建任务
            </Button>
          </div>
        </div>
      </div>

      <div className="flex h-full">
        {/* 左侧：任务列表 */}
        <div className="w-1/2 border-r border-custom-border-200 bg-custom-background-100 p-6">
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className={`cursor-pointer rounded-lg border p-4 transition-all hover:shadow-sm ${
                  selectedTask?.id === task.id
                    ? "border-blue-300 bg-blue-50 ring-2 ring-blue-500"
                    : "border-custom-border-200 bg-custom-background-100 hover:bg-custom-background-80"
                }`}
                onClick={() => setSelectedTask(task)}
              >
                <div className="flex items-start gap-3">
                  {getStatusIcon(task.status)}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-custom-text-100 text-sm">{task.title}</h3>
                      <div className="flex gap-1">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(task.priority)}`}>
                          {getPriorityLabel(task.priority)}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(task.status)}`}>
                          {getStatusLabel(task.status)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-custom-text-300 mb-2">{task.description}</p>

                    <div className="flex items-center justify-between text-xs text-custom-text-300">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>{task.assignee}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{task.estimated_hours}h</span>
                        </div>
                        {task.dependencies.length > 0 && (
                          <div className="flex items-center gap-1">
                            <GitBranch className="h-3 w-3" />
                            <span>{task.dependencies.length} 依赖</span>
                          </div>
                        )}
                      </div>
                      <span className="text-blue-600 font-mono">{task.issue_id}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 右侧：任务详情 */}
        <div className="flex-1 p-6">
          {selectedTask ? (
            <div className="space-y-6">
              {/* 任务基本信息 */}
              <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(selectedTask.status)}
                    <div>
                      <h2 className="text-xl font-semibold text-custom-text-100">{selectedTask.title}</h2>
                      <p className="text-custom-text-300 mt-1">来源：{selectedTask.plan}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(selectedTask.priority)}`}>
                      {getPriorityLabel(selectedTask.priority)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedTask.status)}`}>
                      {getStatusLabel(selectedTask.status)}
                    </span>
                  </div>
                </div>

                <p className="text-custom-text-300 mb-4">{selectedTask.description}</p>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-custom-text-300">负责人</span>
                    <p className="font-medium text-custom-text-100">{selectedTask.assignee}</p>
                  </div>
                  <div>
                    <span className="text-custom-text-300">Issue ID</span>
                    <p className="font-medium text-blue-600 font-mono">{selectedTask.issue_id}</p>
                  </div>
                  <div>
                    <span className="text-custom-text-300">预计工时</span>
                    <p className="font-medium text-custom-text-100">{selectedTask.estimated_hours} 小时</p>
                  </div>
                  <div>
                    <span className="text-custom-text-300">实际工时</span>
                    <p className="font-medium text-custom-text-100">{selectedTask.actual_hours} 小时</p>
                  </div>
                </div>
              </div>

              {/* 任务依赖 */}
              {selectedTask.dependencies.length > 0 && (
                <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                  <h3 className="font-medium text-custom-text-100 mb-4 flex items-center gap-2">
                    <GitBranch className="h-4 w-4" />
                    任务依赖
                  </h3>
                  <div className="space-y-2">
                    {selectedTask.dependencies.map((depId: number) => {
                      const depTask = tasks.find(t => t.id === depId);
                      return depTask ? (
                        <div key={depId} className="flex items-center gap-3 p-3 rounded-lg bg-custom-background-80">
                          {getStatusIcon(depTask.status)}
                          <div className="flex-1">
                            <span className="text-sm font-medium text-custom-text-100">{depTask.title}</span>
                            <p className="text-xs text-custom-text-300">{depTask.assignee} • {depTask.issue_id}</p>
                          </div>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(depTask.status)}`}>
                            {getStatusLabel(depTask.status)}
                          </span>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              {/* 进度跟踪 */}
              <div className="rounded-lg border border-custom-border-200 bg-custom-background-100 p-6">
                <h3 className="font-medium text-custom-text-100 mb-4">进度跟踪</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-custom-text-300">工时进度</span>
                      <span className="text-custom-text-100">
                        {selectedTask.actual_hours} / {selectedTask.estimated_hours} 小时
                      </span>
                    </div>
                    <div className="w-full bg-custom-background-80 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full"
                        style={{
                          width: `${Math.min((selectedTask.actual_hours / selectedTask.estimated_hours) * 100, 100)}%`
                        }}
                       />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-custom-text-300">创建时间</span>
                      <p className="font-medium text-custom-text-100">{selectedTask.created_at}</p>
                    </div>
                    <div>
                      <span className="text-custom-text-300">工时效率</span>
                      <p className="font-medium text-custom-text-100">
                        {selectedTask.actual_hours > 0 ?
                          Math.round((selectedTask.estimated_hours / selectedTask.actual_hours) * 100) : 0}%
                      </p>
                    </div>
                    <div>
                      <span className="text-custom-text-300">剩余工时</span>
                      <p className="font-medium text-custom-text-100">
                        {Math.max(selectedTask.estimated_hours - selectedTask.actual_hours, 0)} 小时
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex gap-3">
                <Button variant="primary" size="sm">
                  在 Plane 中打开
                </Button>
                <Button variant="outline-danger" size="sm">
                  更新状态
                </Button>
                <Button variant="outline-danger" size="sm">
                  记录工时
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <CheckCircle2 className="h-12 w-12 text-custom-text-300 mb-4" />
              <h3 className="text-lg font-medium text-custom-text-100 mb-2">
                选择一个任务
              </h3>
              <p className="text-sm text-custom-text-300 max-w-md">
                从左侧列表中选择一个任务来查看详细信息和依赖关系
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TasksPage;
