"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

const SpecKitPage = () => {
  const { workspaceSlug, projectId } = useParams();
  const router = useRouter();

  useEffect(() => {
    // 默认重定向到规范工作流页面
    router.replace(`/${workspaceSlug}/projects/${projectId}/spec-kit/workflow`);
  }, [workspaceSlug, projectId, router]);

  return (
    <div className="flex flex-1 items-center justify-center text-sm text-custom-text-200">
      重定向中...
    </div>
  );
};

export default SpecKitPage;
