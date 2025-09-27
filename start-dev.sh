#!/bin/bash

# Plane 开发环境一键启动脚本
# 使用方法: ./start-dev.sh

set -e

echo "🚀 启动 Plane 开发环境..."
echo "=================================="

# 颜色定义
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查必要的命令
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo -e "${RED}❌ 错误: $1 未安装${NC}"
        exit 1
    fi
}

echo -e "${BLUE}📋 检查系统环境...${NC}"
check_command docker
check_command pnpm
check_command python3

# 检查 Docker 是否运行
if ! docker info &> /dev/null; then
    echo -e "${RED}❌ 错误: Docker 未运行，请先启动 Docker${NC}"
    exit 1
fi

echo -e "${GREEN}✅ 系统环境检查完成${NC}"

# 检查端口冲突
echo -e "${BLUE}🔍 检查端口占用情况...${NC}"
CRITICAL_PORTS="3000 5433 6379 8000 9000"
CONFLICTS_FOUND=false

for port in $CRITICAL_PORTS; do
    if lsof -ti:$port > /dev/null 2>&1; then
        PID=$(lsof -ti:$port)
        echo -e "${YELLOW}⚠️  端口 $port 被进程 $PID 占用${NC}"
        CONFLICTS_FOUND=true
    fi
done

if [ "$CONFLICTS_FOUND" = true ]; then
    echo -e "${RED}❌ 发现端口冲突！${NC}"
    echo -e "${BLUE}💡 建议先运行 ./stop-dev.sh 停止现有服务${NC}"
    read -p "是否强制清理占用的端口? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${BLUE}🧹 清理端口冲突...${NC}"
        for port in $CRITICAL_PORTS; do
            PID=$(lsof -ti:$port 2>/dev/null)
            if [ ! -z "$PID" ]; then
                echo -e "${RED}  停止端口 $port 上的进程 $PID${NC}"
                kill -9 $PID 2>/dev/null || true
            fi
        done
        sleep 2
        echo -e "${GREEN}✅ 端口清理完成${NC}"
    else
        echo -e "${RED}❌ 启动取消${NC}"
        exit 1
    fi
else
    echo -e "${GREEN}✅ 端口检查通过${NC}"
fi

# 1. 启动基础设施服务
echo -e "${BLUE}🗄️  启动基础设施服务...${NC}"

# 停止并清理旧的 RabbitMQ 容器
docker stop plane-rabbitmq 2>/dev/null || true
docker rm plane-rabbitmq 2>/dev/null || true

# 启动基础服务
docker compose -f docker-compose-local.yml up plane-db plane-redis plane-minio -d

# 启动 RabbitMQ
docker run -d --name plane-rabbitmq \
  --network plane_dev_env \
  -p 5672:5672 -p 15672:15672 \
  -e RABBITMQ_DEFAULT_USER=plane \
  -e RABBITMQ_DEFAULT_PASS=plane \
  rabbitmq:3.13.6-management-alpine

echo -e "${GREEN}✅ 基础设施服务启动完成${NC}"

# 等待服务启动
echo -e "${YELLOW}⏳ 等待服务启动 (10秒)...${NC}"
sleep 10

# 2. 启动前端应用
echo -e "${BLUE}🌐 启动前端应用...${NC}"

# 清理旧的PID文件
rm -f .frontend.pid .web.pid .admin.pid .space.pid

# 启动Web应用 (端口3000)
echo -e "${BLUE}  启动Web应用 (端口3000)...${NC}"
cd apps/web
nohup pnpm dev --port 3000 > ../../web.log 2>&1 &
WEB_PID=$!
echo $WEB_PID > ../../.web.pid
echo -e "${GREEN}  ✅ Web应用启动中 (PID: $WEB_PID)${NC}"
cd ../..

# 创建总的前端PID文件（用于向后兼容，仅包含 Web PID）
echo "$WEB_PID" > .frontend.pid

# 3. 启动后端API服务 (后台运行)
echo -e "${BLUE}🔧 启动后端API服务...${NC}"

cd apps/api

# 启动API服务器前保证默认实例已创建
REDIS_URL='redis://localhost:6379/' DATABASE_URL='postgresql://plane:plane@localhost:5433/plane' ./venv312/bin/python manage.py ensure_default_instance --settings=plane.settings.local || true

# 启动API服务器
nohup bash -c "
export REDIS_URL='redis://localhost:6379/'
export DATABASE_URL='postgresql://plane:plane@localhost:5433/plane'
export ADMIN_BASE_URL=''
export APP_BASE_URL='http://localhost:3000'
export SPACE_BASE_URL=''
export CORS_ALLOWED_ORIGINS='http://localhost:3000'
export RABBITMQ_HOST='localhost'
export RABBITMQ_USER='plane'
export RABBITMQ_PASSWORD='plane'
./venv312/bin/python manage.py runserver 0.0.0.0:8000 --settings=plane.settings.local
" > ../api.log 2>&1 &

API_PID=$!
echo $API_PID > ../.api.pid

cd ..

echo -e "${GREEN}✅ 后端API服务启动中 (PID: $API_PID)${NC}"

# 等待服务完全启动
echo -e "${YELLOW}⏳ 等待所有服务完全启动 (15秒)...${NC}"
sleep 15

# 检查服务状态
echo -e "${BLUE}🔍 检查服务状态...${NC}"

# 检查函数
check_service() {
    local url=$1
    local name=$2
    local port=$3
    local max_attempts=3
    local attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s --connect-timeout 5 "$url" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $name ($port) 运行正常${NC}"
            return 0
        fi
        attempt=$((attempt + 1))
        if [ $attempt -le $max_attempts ]; then
            sleep 2
        fi
    done
    
    # 检查端口是否被占用
    if lsof -ti:$port > /dev/null 2>&1; then
        echo -e "${YELLOW}⚠️  $name ($port) 端口已占用，但服务可能还在启动中...${NC}"
    else
        echo -e "${RED}❌ $name ($port) 启动失败${NC}"
    fi
    return 1
}

# 检查Docker服务
echo -e "${BLUE}  检查基础设施服务...${NC}"
if docker ps --filter "name=plane-db" --filter "status=running" | grep -q plane-db; then
    echo -e "${GREEN}  ✅ 数据库服务运行正常${NC}"
else
    echo -e "${RED}  ❌ 数据库服务异常${NC}"
fi

if docker ps --filter "name=plane-redis" --filter "status=running" | grep -q plane-redis; then
    echo -e "${GREEN}  ✅ Redis服务运行正常${NC}"
else
    echo -e "${RED}  ❌ Redis服务异常${NC}"
fi

if docker ps --filter "name=plane-rabbitmq" --filter "status=running" | grep -q plane-rabbitmq; then
    echo -e "${GREEN}  ✅ RabbitMQ服务运行正常${NC}"
else
    echo -e "${RED}  ❌ RabbitMQ服务异常${NC}"
fi

# 检查前端服务
echo -e "${BLUE}  检查前端应用...${NC}"
check_service "http://localhost:3000" "Web应用" "3000"

# 检查API服务
echo -e "${BLUE}  检查API服务...${NC}"
check_service "http://localhost:8000/api/instances/" "API服务" "8000"

echo ""
echo -e "${GREEN}🎉 Plane 开发环境启动完成！${NC}"
echo "=================================="
echo -e "${BLUE}📍 访问地址:${NC}"
echo "  • 主应用:     http://localhost:3000"
echo "  • API服务:    http://localhost:8000"
echo "  • RabbitMQ:   http://localhost:15672/ (plane/plane)"
echo ""
echo -e "${BLUE}📝 日志文件:${NC}"
echo "  • Web日志:    ./web.log"
echo "  • API日志:    ./api.log"
echo ""
echo -e "${BLUE}🛑 停止服务:${NC}"
echo "  运行: ./stop-dev.sh"
echo ""
echo -e "${YELLOW}💡 故障排除:${NC}"
echo "  • 如果服务启动失败，请检查对应的日志文件"
echo "  • 如果端口冲突，运行 ./stop-dev.sh 停止所有服务"
echo "  • 如果数据库连接失败，请确认 Docker 服务正在运行"
echo "  • 前端应用可能需要1-2分钟才能完全启动"
echo ""
echo -e "${BLUE}📊 实时监控:${NC}"
echo "  • 查看进程: ps aux | grep -E '(next|pnpm|python)'"
echo "  • 查看端口: lsof -i :3000-3002,5432,6379,8000"
echo "  • 查看Docker: docker ps"
