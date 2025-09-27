# Plane 项目启动指南

## 📋 项目概述

**Plane** 是一个现代化的项目管理平台，采用微服务架构，包含多个前端应用和后端API服务。

### 🏗️ 技术架构

```
┌─────────────────────────────────────────────────────────────┐
│                    前端应用层                                  │
├─────────────────┬─────────────────┬─────────────────────────┤
│   Web App       │   Admin App     │   Space App             │
│   (端口3000)     │   (端口3001)     │   (端口3002)             │
│   主应用界面      │   管理员界面      │   空间协作界面            │
└─────────────────┴─────────────────┴─────────────────────────┘
                           │
                    API Gateway
                           │
┌─────────────────────────────────────────────────────────────┐
│                    后端服务层                                  │
├─────────────────────────────────────────────────────────────┤
│   Django API Server (端口8000)                              │
│   - RESTful API                                            │
│   - 用户认证与授权                                            │
│   - 项目管理逻辑                                              │
│   - 文件上传处理                                              │
└─────────────────────────────────────────────────────────────┘
                           │
┌─────────────────────────────────────────────────────────────┐
│                    基础设施层                                  │
├─────────────────┬─────────────────┬─────────────────────────┤
│  PostgreSQL     │     Redis       │    RabbitMQ             │
│  (端口5432)      │   (端口6379)     │   (端口5672)             │
│  主数据库        │   缓存/会话      │   消息队列               │
├─────────────────┼─────────────────┼─────────────────────────┤
│    MinIO        │  Celery Worker  │                         │
│  (端口9000)      │   后台任务处理   │                         │
│  对象存储        │                │                         │
└─────────────────┴─────────────────┴─────────────────────────┘
```

### 📁 项目结构

```
plane/
├── apps/                          # 应用目录
│   ├── admin/                     # 管理员前端应用
│   ├── api/                       # Django API 后端
│   │   ├── venv312/              # Python 虚拟环境
│   │   ├── manage.py             # Django 管理脚本
│   │   └── plane/                # 核心应用代码
│   ├── live/                     # 实时通信服务
│   ├── space/                    # 空间协作前端
│   └── web/                      # 主前端应用
├── docker-compose-local.yml      # 本地开发 Docker 配置
├── .env                          # 环境变量配置
└── package.json                  # 根目录包管理
```

## 🚀 快速启动指南

### 前置要求

- **Node.js**: >= 20.19.3 (推荐 >= 22.18.0)
- **Python**: 3.12+
- **Docker**: 已安装并运行
- **pnpm**: 包管理器

### 🔧 启动步骤（推荐）

```bash
# 在项目根目录
./start-dev.sh
```

脚本会自动完成：

- 启动 Docker 中的 PostgreSQL / Redis / MinIO / RabbitMQ；
- 启动前端 Web (3000) 与后端 API (8000)；
- 运行 `migrate`、`ensure_default_instance`、`seed_spec_kit_demo`，确保默认工作区、项目与 Spec Kit 演示数据就绪。

停止服务时使用：

```bash
./stop-dev.sh  # 仅停止容器与进程，不再清空数据库卷
```

> **提示**：首次启动时脚本会自动创建管理员账号、默认工作区、默认项目（可通过环境变量覆盖），以及旅游规划主题的 Spec Kit 演示数据。

### 🔧 手动初始化（可选）

如需手动执行各步骤或自定义流程，可参考以下命令：

```bash
# 1. 运行数据库迁移
cd apps/api
REDIS_URL='redis://localhost:6379/' \
DATABASE_URL='postgresql://plane:plane@localhost:5433/plane' \
./venv312/bin/python manage.py migrate --settings=plane.settings.local

# 2. 确保默认实例 / 工作区 / 项目 / Admin 账号，并自动灌入示例数据
REDIS_URL='redis://localhost:6379/' \
DATABASE_URL='postgresql://plane:plane@localhost:5433/plane' \
./venv312/bin/python manage.py ensure_default_instance --settings=plane.settings.local

# 3. 若需为其他项目另行灌演示数据
REDIS_URL='redis://localhost:6379/' \
DATABASE_URL='postgresql://plane:plane@localhost:5433/plane' \
./venv312/bin/python manage.py seed_spec_kit_demo <project_uuid> --settings=plane.settings.local

# 4. 手动启动前端/后端（仅在需要单独调试时使用）
pnpm --dir ../../apps/web dev --port 3000
./venv312/bin/python manage.py runserver 0.0.0.0:8000 --settings=plane.settings.local
```

Celery、RabbitMQ 等后台任务目前可选，如需要同样可单独启动。

### 🔑 默认初始化参数

`ensure_default_instance` 支持通过环境变量覆盖默认值：

| 环境变量 | 默认值 | 说明 |
|---|---|---|
| `PLANE_DEFAULT_ADMIN_EMAIL` | `admin@example.com` | 初始化管理员邮箱 |
| `PLANE_DEFAULT_ADMIN_PASSWORD` | `admin123456` | 初始化管理员密码 |
| `PLANE_DEFAULT_ADMIN_FIRST_NAME` | `Plane` | 管理员名 |
| `PLANE_DEFAULT_ADMIN_LAST_NAME` | `Admin` | 管理员姓 |
| `PLANE_DEFAULT_INSTANCE_NAME` | `Plane Local` | 默认实例名称 |
| `PLANE_DEFAULT_WORKSPACE_SLUG` | `default-workspace` | 默认工作区 slug |
| `PLANE_DEFAULT_WORKSPACE_NAME` | `Default Workspace` | 默认工作区名称 |
| `PLANE_DEFAULT_PROJECT_NAME` | `示例项目` | 默认项目名称 |
| `PLANE_DEFAULT_PROJECT_IDENTIFIER` | `DEMO` | 默认项目缩写 |
| `PLANE_DEFAULT_SEED_ISSUE_COUNT` | `5` | 演示规范数量 |

启动脚本会使用这些默认值，你可在 `.env` 或终端中覆盖。

### 🌐 访问地址

- **主应用**: http://localhost:3000
- **管理界面**: http://localhost:3001/god-mode/
- **空间应用**: http://localhost:3002/spaces/
- **API服务**: http://localhost:8000
- **RabbitMQ管理界面**: http://localhost:15672/ (用户名/密码: plane/plane)

## 🛠️ 开发环境配置

### 环境变量说明

项目根目录的 `.env` 文件包含以下重要配置：

```bash
# 数据库配置
DATABASE_URL="postgresql://plane:plane@localhost:5432/plane"
POSTGRES_HOST="localhost"
POSTGRES_DB="plane"
POSTGRES_USER="plane"
POSTGRES_PASSWORD="plane"

# Redis 配置
REDIS_URL="redis://localhost:6379/"
REDIS_HOST="localhost"

# RabbitMQ 配置
RABBITMQ_HOST="localhost"
RABBITMQ_USER="plane"
RABBITMQ_PASSWORD="plane"

# 应用 URL 配置
ADMIN_BASE_URL="http://localhost:3001"
APP_BASE_URL="http://localhost:3000"
SPACE_BASE_URL="http://localhost:3002"

# CORS 配置
CORS_ALLOWED_ORIGINS="http://localhost:3000,http://localhost:3001,http://localhost:3002"
```

### 数据库管理

```bash
# 运行数据库迁移
cd apps/api
./venv312/bin/python manage.py migrate --settings=plane.settings.local

# 创建超级用户
./venv312/bin/python manage.py createsuperuser --settings=plane.settings.local
```

## 🔍 故障排除

### 常见问题

1. **401 认证错误**
   - 确保通过Web界面完成初始登录
   - 检查CORS配置是否正确

2. **RabbitMQ连接失败**
   - 确保RabbitMQ容器正在运行
   - 检查端口5672是否可访问

3. **前端应用无法加载**
   - 检查Node.js版本是否符合要求
   - 运行 `pnpm install` 重新安装依赖

4. **数据库连接问题**
   - 确保PostgreSQL容器正在运行
   - 检查数据库连接字符串

### 服务状态检查

```bash
# 检查Docker服务状态
docker compose -f docker-compose-local.yml ps

# 检查端口占用
lsof -i :3000,3001,3002,8000,5432,6379,5672

# 测试API连接
curl http://localhost:8000/api/instances/
```

## 📦 部署相关

### 生产环境配置

- 修改 `.env` 文件中的生产环境变量
- 使用 `docker-compose.yml` 进行容器化部署
- 配置反向代理 (Nginx/Caddy)
- 设置SSL证书

### 备份策略

- **数据库备份**: PostgreSQL 定期备份
- **文件存储备份**: MinIO 对象存储备份
- **配置备份**: 环境变量和配置文件备份

## 📞 支持与联系

- **项目文档**: 查看 `CONTRIBUTING.md`
- **问题反馈**: 创建 GitHub Issue
- **开发指南**: 参考 `apps/` 目录下各应用的README

---

**最后更新**: 2025年9月18日
**版本**: 开发环境 v1.0.0
