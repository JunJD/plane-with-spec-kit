"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Plus, FileText, Clock, User } from "lucide-react";
import { Button } from "@plane/ui";
import { specKitService } from "@/services/spec-kit.service";

const SpecificationsPage = () => {
  const { workspaceSlug, projectId } = useParams();
  const [specifications, setSpecifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSpecifications = async () => {
      if (!workspaceSlug || !projectId) return;

      try {
        setLoading(true);
        const data = await specKitService.getSpecifications(
          workspaceSlug.toString(),
          projectId.toString()
        );
        setSpecifications(data || []);
      } catch (error) {
        console.error("Failed to fetch specifications:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSpecifications();
  }, [workspaceSlug, projectId]);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
      case "done":
        return "bg-green-100 text-green-800";
      case "in_progress":
      case "active":
        return "bg-blue-100 text-blue-800";
      case "draft":
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
      case "done":
        return "已完成";
      case "in_progress":
      case "active":
        return "进行中";
      case "draft":
        return "草稿";
      case "pending":
        return "待处理";
      default:
        return status || "未知";
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-custom-border-200 bg-custom-background-100 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-custom-text-100">规范管理</h1>
            <p className="mt-1 text-sm text-custom-text-300">
              管理所有功能规范，开启规范驱动开发流程
            </p>
          </div>
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            创建规范
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-custom-primary-100 mb-4" />
            <p className="text-sm text-custom-text-300">加载规范数据...</p>
          </div>
        ) : specifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-custom-text-300 mb-4" />
            <h3 className="text-lg font-medium text-custom-text-100 mb-2">
              还没有任何规范
            </h3>
            <p className="text-sm text-custom-text-300 mb-4 max-w-md">
              开始创建您的第一个功能规范，通过结构化的方式定义需求和验收标准
            </p>
            <Button variant="primary">
              <Plus className="h-4 w-4 mr-2" />
              创建第一个规范
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {specifications.map((spec: any) => (
              <div
                key={spec.id}
                className="border border-custom-border-200 rounded-lg p-4 hover:bg-custom-background-80 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-medium text-custom-text-100">
                        {spec.issue_detail?.name || spec.user_story?.substring(0, 50) + "..." || "未命名规范"}
                      </h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(spec.status)}`}>
                        {getStatusDisplay(spec.status)}
                      </span>
                    </div>
                    <p className="text-sm text-custom-text-300 mb-3">
                      {spec.user_story?.substring(0, 100) + "..." || "暂无描述"}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-custom-text-300">
                      <div className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        <span>规范 #{spec.issue_detail?.id || spec.id}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(spec.created_at).toLocaleDateString()}</span>
                      </div>
                      {spec.module_detail && (
                        <div className="flex items-center gap-1">
                          <span>模块: {spec.module_detail.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SpecificationsPage;
