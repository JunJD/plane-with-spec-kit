"use client";

import { useState } from "react";
import { BarChart3, TrendingUp, FileText, CheckCircle, Clock, AlertCircle } from "lucide-react";

// 模拟数据
const mockStats = {
  totalSpecs: 12,
  completedSpecs: 5,
  inProgressSpecs: 4,
  plannedSpecs: 3,
  totalTasks: 156,
  completedTasks: 89,
  inProgressTasks: 45,
  blockedTasks: 22,
};

const mockProjects = [
  {
    id: 1,
    name: "电商平台",
    specs: 8,
    completedSpecs: 3,
    tasks: 98,
    completedTasks: 65,
    progress: 66,
  },
  {
    id: 2,
    name: "用户管理系统",
    specs: 4,
    completedSpecs: 2,
    tasks: 58,
    completedTasks: 24,
    progress: 41,
  },
];

const DashboardPage = () => {
  const [stats] = useState(mockStats);
  const [projects] = useState(mockProjects);

  const StatCard = ({ icon: Icon, title, value, subtitle, color = "blue" }: any) => (
    <div className="border border-custom-border-200 rounded-lg p-4 bg-custom-background-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-custom-text-300">{title}</p>
          <p className="text-2xl font-bold text-custom-text-100 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-custom-text-300 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-2 rounded-lg bg-${color}-100`}>
          <Icon className={`h-5 w-5 text-${color}-600`} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full w-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
        <div>
          <h1 className="text-xl font-semibold text-custom-text-100">项目看板</h1>
          <p className="mt-1 text-sm text-custom-text-300">
            查看所有 Spec Kit 项目的进展和统计信息
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Stats Overview */}
        <div>
          <h2 className="text-lg font-medium text-custom-text-100 mb-4">总体统计</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={FileText}
              title="总规范数"
              value={stats.totalSpecs}
              subtitle={`${stats.completedSpecs} 已完成`}
              color="blue"
            />
            <StatCard
              icon={CheckCircle}
              title="已完成规范"
              value={stats.completedSpecs}
              subtitle={`${Math.round((stats.completedSpecs / stats.totalSpecs) * 100)}% 完成率`}
              color="green"
            />
            <StatCard
              icon={Clock}
              title="进行中规范"
              value={stats.inProgressSpecs}
              subtitle={`${stats.plannedSpecs} 计划中`}
              color="yellow"
            />
            <StatCard
              icon={TrendingUp}
              title="总任务数"
              value={stats.totalTasks}
              subtitle={`${stats.completedTasks} 已完成`}
              color="purple"
            />
          </div>
        </div>

        {/* Task Status */}
        <div>
          <h2 className="text-lg font-medium text-custom-text-100 mb-4">任务状态分布</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard
              icon={CheckCircle}
              title="已完成任务"
              value={stats.completedTasks}
              subtitle={`${Math.round((stats.completedTasks / stats.totalTasks) * 100)}%`}
              color="green"
            />
            <StatCard
              icon={Clock}
              title="进行中任务"
              value={stats.inProgressTasks}
              subtitle="正在开发"
              color="blue"
            />
            <StatCard
              icon={AlertCircle}
              title="阻塞任务"
              value={stats.blockedTasks}
              subtitle="需要关注"
              color="red"
            />
          </div>
        </div>

        {/* Projects Overview */}
        <div>
          <h2 className="text-lg font-medium text-custom-text-100 mb-4">项目进展</h2>
          <div className="space-y-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="border border-custom-border-200 rounded-lg p-4 bg-custom-background-100"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium text-custom-text-100">{project.name}</h3>
                  <span className="text-sm text-custom-text-300">{project.progress}% 完成</span>
                </div>

                <div className="w-full bg-custom-background-80 rounded-full h-2 mb-3">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-custom-text-300">规范</p>
                    <p className="font-medium text-custom-text-100">
                      {project.completedSpecs}/{project.specs}
                    </p>
                  </div>
                  <div>
                    <p className="text-custom-text-300">任务</p>
                    <p className="font-medium text-custom-text-100">
                      {project.completedTasks}/{project.tasks}
                    </p>
                  </div>
                  <div>
                    <p className="text-custom-text-300">规范完成率</p>
                    <p className="font-medium text-custom-text-100">
                      {Math.round((project.completedSpecs / project.specs) * 100)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-custom-text-300">任务完成率</p>
                    <p className="font-medium text-custom-text-100">
                      {Math.round((project.completedTasks / project.tasks) * 100)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
