# 种子盒（Zhongzihe）

面向公益内容团队的素材、项目、拍摄清单、脚本清单和内容生产工具。项目支持自定义拍摄模板，并通过 CloudBase 提供登录、数据同步和 AI 草稿生成接口。

> 当前仓库包含本地应用和 CloudBase API 后端；微信公众号、小红书的官方发布接口尚未接入。

## 功能概览

- 素材库、授权状态和项目关联
- 项目、拍摄清单与脚本清单
- 可新增、复制、编辑、排序和切换自定义模板
- 公众号素材稿、小红书素材稿和海报文案草稿
- OpenAI-compatible 模型接口与本地规则兜底
- CloudBase 登录、数据同步、文件上传和管理员配置
- SRT/CSV 导出以及成片传播效果记录

## 项目结构

```text
.
├─ functions/api/
│  ├─ index.js                 # CloudBase API 云函数
│  ├─ package.json             # 云函数运行时依赖
│  └─ public/                  # 静态前端
├─ cloudbaserc.json            # CloudBase 环境和函数配置
├─ local-server.js             # 本地静态服务器与 API 代理
├─ deploy.ps1 / deploy.cmd     # CloudBase 部署脚本
├─ check-db.js                 # CloudBase 数据库检查脚本
└─ package.json                # 本地工具依赖和启动命令
```

## 本地运行

### 环境要求

- Node.js 20 或更高版本
- 可访问现有 CloudBase API；如需部署，需安装并登录 CloudBase CLI

### 启动

```powershell
npm install
npm run local
```

打开 <http://127.0.0.1:4173>。

本地服务器默认代理到 `local-server.js` 中的 CloudBase 地址。需要切换环境时，在 PowerShell 中设置：

```powershell
$env:CLOUD_API_BASE = 'https://your-cloudbase-domain.example.com'
npm run local
```

也可以设置 `$env:PORT` 修改本地端口。

## CloudBase 部署

### 1. 安装依赖并登录

在项目根目录执行：

```powershell
npm install
npx tcb login
```

也可以使用已经安装在 `node_modules` 中的 CloudBase CLI。

### 2. 检查环境配置

确认 [`cloudbaserc.json`](cloudbaserc.json) 中的 `envId` 是目标 CloudBase 环境。该文件不保存注册邀请码、模型 API Key 或微信公众号/小红书凭证。

### 3. 配置注册邀请码

`REGISTER_CODE` 不放入 GitHub。部署前请在 CloudBase 控制台的 `api` 云函数环境变量中配置：

```text
REGISTER_CODE=你的新邀请码
```

仓库中的 `set-invite.ps1` 只会提示这项安全要求，不会读取或保存邀请码。

### 4. 部署

```powershell
.\deploy.ps1
```

或：

```powershell
.\deploy.cmd
```

部署脚本使用 `--install-dependency true`，因此从 GitHub 全新克隆后不需要把 `functions/api/node_modules` 提交到仓库，CloudBase 会根据 `functions/api/package.json` 安装运行时依赖。当前函数运行时为 Nodejs20.19。

脚本会创建或确认 `/` 到 `api` 函数的 HTTP 路由。不要额外创建 `/api` 前缀路由，否则会导致应用的 `/api/*` 请求路径被错误剥离。

### 5. 检查数据库

在已完成 CloudBase CLI 登录且依赖可用的环境中执行：

```powershell
node check-db.js
```

## 安全约定

- 不要提交 `.env`、邀请码、模型 API Key、AppSecret、数据库备份或 `node_modules`。
- 曾经出现在配置文件或聊天记录中的邀请码和密钥应当轮换，不要继续复用。
- CloudBase 环境 ID和 API 域名可以用于定位环境，但不等于访问凭证。
- 公开仓库只存放源码和非敏感配置；生产凭证应放在 CloudBase 控制台或其他 Secret 管理系统。

## 当前边界

当前内容创作是“AI 草稿 + 人工审核 + 手动发布”。公众号草稿箱、小红书官方发布接口、定时发布和自动流量取数需要后续按照各平台开放权限单独接入。

## 许可证与使用

本仓库当前用于项目内部开发和部署。公开仓库不代表其中的公益素材、人物信息或第三方平台凭证可以自由复制或公开使用；使用真实素材前仍需确认授权、隐私和机构审核要求。
