#!/bin/bash

# Plane 开发环境停止脚本
# 使用方法: ./stop-dev.sh

echo "🛑 停止 Plane 开发环境..."
echo "=================================="

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 停止前端应用 (通过端口)
echo -e "${BLUE}🌐 停止前端应用...${NC}"

# 停止端口3000 (web)
WEB_PID=$(lsof -ti:3000)
if [ ! -z "$WEB_PID" ]; then
    echo -e "${BLUE}  停止Web应用 (端口3000, PID: $WEB_PID)...${NC}"
    kill $WEB_PID 2>/dev/null || true
    echo -e "${GREEN}  ✅ Web应用已停止${NC}"
fi

# 停止端口3001 (admin)
ADMIN_PID=$(lsof -ti:3001)
if [ ! -z "$ADMIN_PID" ]; then
    echo -e "${BLUE}  停止Admin应用 (端口3001, PID: $ADMIN_PID)...${NC}"
    kill $ADMIN_PID 2>/dev/null || true
    echo -e "${GREEN}  ✅ Admin应用已停止${NC}"
fi

# 停止端口3002 (space)
SPACE_PID=$(lsof -ti:3002)
if [ ! -z "$SPACE_PID" ]; then
    echo -e "${BLUE}  停止Space应用 (端口3002, PID: $SPACE_PID)...${NC}"
    kill $SPACE_PID 2>/dev/null || true
    echo -e "${GREEN}  ✅ Space应用已停止${NC}"
fi

# 清理PID文件
rm -f .frontend.pid .web.pid .admin.pid .space.pid 2>/dev/null || true

# 停止API服务
if [ -f .api.pid ]; then
    API_PID=$(cat .api.pid)
    echo -e "${BLUE}🔧 停止API服务 (PID: $API_PID)...${NC}"
    kill $API_PID 2>/dev/null || true
    rm .api.pid
    echo -e "${GREEN}✅ API服务已停止${NC}"
else
    echo -e "${YELLOW}⚠️  未找到API服务进程${NC}"
fi

# 停止其他相关进程
echo -e "${BLUE}🔍 清理其他相关进程...${NC}"

# 停止turbo进程
pkill -f "turbo run dev" 2>/dev/null && echo -e "${GREEN}  ✅ Turbo进程已停止${NC}" || true

# 停止pnpm dev进程
pkill -f "pnpm.*dev" 2>/dev/null && echo -e "${GREEN}  ✅ PNPM Dev进程已停止${NC}" || true

# 停止所有next dev进程
pkill -f "next dev" 2>/dev/null && echo -e "${GREEN}  ✅ Next.js Dev进程已停止${NC}" || true

# 停止tsdown watch进程
pkill -f "tsdown.*--watch" 2>/dev/null && echo -e "${GREEN}  ✅ TypeScript编译进程已停止${NC}" || true

# 停止Django服务
pkill -f "manage.py runserver" 2>/dev/null && echo -e "${GREEN}  ✅ Django服务已停止${NC}" || true

# 停止Celery worker
pkill -f "celery.*worker" 2>/dev/null && echo -e "${GREEN}  ✅ Celery Worker已停止${NC}" || true

# 停止Docker服务
echo -e "${BLUE}🗄️  停止基础设施服务...${NC}"

# 停止docker-compose服务（保留数据卷）
docker compose -f docker-compose-local.yml stop 2>/dev/null && echo -e "${GREEN}  ✅ Docker Compose服务已停止${NC}" || echo -e "${YELLOW}  ⚠️  Docker Compose停止时出现问题${NC}"

# 停止可能的独立容器
docker stop plane-rabbitmq 2>/dev/null && echo -e "${GREEN}  ✅ RabbitMQ容器已停止${NC}" || true
docker rm plane-rabbitmq 2>/dev/null && echo -e "${GREEN}  ✅ RabbitMQ容器已删除${NC}" || true

# 检查并停止占用关键端口的容器
PORTS_TO_CHECK="5433 6379 8000 9000"
for port in $PORTS_TO_CHECK; do
    PID=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$PID" ]; then
        echo -e "${YELLOW}  ⚠️  端口$port仍被进程$PID占用，尝试停止...${NC}"
        kill $PID 2>/dev/null || true
    fi
done

echo -e "${GREEN}✅ Docker服务已停止${NC}"

# 检查是否还有进程在运行
echo -e "${BLUE}🔍 最终检查所有关键端口...${NC}"
ALL_PORTS="3000,3001,3002,5433,6379,8000,9000"
REMAINING_PORTS=$(lsof -ti:$ALL_PORTS 2>/dev/null)
if [ ! -z "$REMAINING_PORTS" ]; then
    echo -e "${YELLOW}⚠️  发现仍在运行的进程，强制停止...${NC}"
    for pid in $REMAINING_PORTS; do
        PORT_INFO=$(lsof -p $pid 2>/dev/null | grep LISTEN | head -1)
        echo -e "${RED}  强制停止进程 $pid ($PORT_INFO)${NC}"
        kill -9 $pid 2>/dev/null || true
    done
    echo -e "${GREEN}✅ 强制停止完成${NC}"
else
    echo -e "${GREEN}✅ 所有端口已正确释放${NC}"
fi

# 清理日志文件 (可选)
read -p "是否删除日志文件? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -f frontend.log api.log *.log
    echo -e "${GREEN}✅ 日志文件已清理${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Plane 开发环境已完全停止！${NC}"
echo "=================================="
