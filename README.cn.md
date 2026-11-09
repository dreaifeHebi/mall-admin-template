[English](README.md) | 中文

# Mall Admin Template

基于 Vue 3 + Vite + TypeScript + Element Plus 的商城后台管理端模板，用来管理商品、订单、退款、会员和系统设置。

**在线演示：** https://admin-mall.dreaifehebi.com（只读账号 `demo_viewer` / `123456`）

## 在这套模板中的位置

Mall Template 由四个仓库组成，可以一起部署成一个完整的小型商城：

| 仓库 | 作用 |
| --- | --- |
| [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs) | 入口文档、整体架构和本地一起部署的示例 |
| [mall-backend-template](https://github.com/dreaifeHebi/mall-backend-template) | Spring Boot 后端，提供后台 API（`mall-admin`）和商城 API（`mall-portal`） |
| **mall-admin-template**（本仓库） | 后台管理端，对接 `mall-admin` |
| [mall-user-template](https://github.com/dreaifeHebi/mall-user-template) | 商城前台，对接 `mall-portal` |

想把整套模板一起跑起来，从 [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs) 开始。

## 功能

- 登录与权限：JWT 登录、路由守卫、按角色分配菜单和资源
- 商品：列表筛选与导出、新增和编辑、上下架、新品和推荐标记、SKU 库存
- 品牌与分类：品牌 Logo/大图上传、品牌故事；一级/二级分类、分类图标、筛选属性关联
- 订单：状态和日期筛选、导出、详情、修改收货和费用信息、确认收款、发货、备注、关闭和删除
- 退款：退款单筛选、审核通过或拒绝、处理退款
- 会员与管理员：商城会员资料、邮箱验证、冻结；后台管理员和角色分配
- 运营与系统：首页轮播图、角色权限、邮件模板、系统设置
- 只读演示模式：`demo_viewer` 账号只能浏览商品目录、轮播、设置和邮件模板，界面上隐藏含用户信息的页面，写操作在请求层拦截
- 界面默认英文，顶部可切换 `EN / 中文`

## 技术栈

- Vue 3、Vue Router 4、Pinia
- Element Plus（按需引入）
- Vite 6、TypeScript、vue-tsc
- Axios
- 生产镜像：Node 20 构建 + Nginx 1.27 静态托管

## 快速开始

需要 Node.js 20 及以上，并先启动后端 `mall-admin`（默认监听 `http://localhost:8080`，见 [mall-backend-template](https://github.com/dreaifeHebi/mall-backend-template)）。

```bash
npm install
```

复制示例配置，让开发服务器把 `/api` 请求转发到后端（`.env.example` 里是 `VITE_BASE_API=/api` 和 `VITE_PROXY_TARGET=http://localhost:8080`）：

```bash
cp .env.example .env.local
```

启动开发服务器：

```bash
npm run dev
```

打开 `http://localhost:8090`，用下面的账号登录：

| 账号 | 密码 | 说明 |
| --- | --- | --- |
| `admin` | `123456` | 超级管理员 |
| `demo_viewer` | `123456` | 只读演示账号，登录页可一键填入 |

这两个账号由后端的数据库初始化脚本创建。部署到公网前请修改 `admin` 的密码。

其他常用命令：

```bash
npm run typecheck   # 类型检查
npm run build       # 类型检查并构建到 dist/
npm run preview     # 本地预览构建结果（端口 8090）
```

## 配置要点

| 变量 | 作用 |
| --- | --- |
| `VITE_BASE_API` | 浏览器请求后台 API 时使用的前缀，未设置时为 `/api` |
| `VITE_PROXY_TARGET` | 仅开发服务器使用：`/api` 请求去掉前缀后转发到这个地址 |

- **Docker 镜像**：[`Dockerfile`](./Dockerfile) 默认以 `VITE_BASE_API=/api` 构建，[`deployment/nginx.conf`](./deployment/nginx.conf) 把 `/api/` 和 `/uploads/` 转发到 `mall-admin:8080`。整套编排见 [mall-template-docs](https://github.com/dreaifeHebi/mall-template-docs)。
- **前后端分开部署**：构建时把 `VITE_BASE_API` 设为能访问到后台 API 的完整地址，例如 `VITE_BASE_API=https://api.example.com/api npm run build`。
- **图片上传**：[`src/components/ImageUpload.vue`](./src/components/ImageUpload.vue) 上传到 `${VITE_BASE_API}/minio/upload`。路径名沿用了上游接口，后端实际存到本地磁盘，不需要部署 MinIO；要换成 S3、R2 或 OSS，在后端扩展存储实现即可。
- **GitHub Actions**：[`build-and-sync-s3.yml`](./.github/workflows/build-and-sync-s3.yml) 只能手动触发，默认只构建。把 `deploy` 输入设为 `true`，并配置 secret `AWS_ROLE_ARN` 和变量 `ADMIN_BASE_API`、`ADMIN_S3_BUCKET`、`AWS_REGION` 后，会把构建结果同步到 Amazon S3 存储桶。

## 已知限制

- 只读演示账号在界面和请求层做了限制，后端也只给它分配了只读资源；但它是公开账号，演示环境里不要放真实数据。
- 退款审核只处理退款单，真实的原路退款需要后端接入并配置支付渠道。
- 会员等级和积分已从界面移除，数据库里的相关表保留只为兼容后端模型。

## 开发记录

从上游 Vue 2 后台改造到当前版本的过程记录见 [docs/migration-notes.md](./docs/migration-notes.md)。

## 许可证

本项目基于 [Apache License 2.0](./LICENSE) 发布。

本项目改造自 [macrozheng/mall](https://github.com/macrozheng/mall) 及其后台前端 [macrozheng/mall-admin-web](https://github.com/macrozheng/mall-admin-web)（均为 Apache-2.0），感谢原作者。
