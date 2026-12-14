# RD Workbench（研发工作台）

研发部月度工作与积分管理系统：Vue 3 + NestJS + PostgreSQL 18 的 pnpm monorepo。

- `apps/web`：Vue 3 + TypeScript + Vite 前端
- `apps/api`：NestJS + Fastify + 原生 SQL（`pg`）+ pg-boss 后端
- `packages/shared`：共享类型、错误码、积分/容量/跨月/建议等纯函数引擎
- `deploy/`：nginx、systemd 与安装/备份/回滚脚本
- `tests/e2e`：基于本机 Chrome 的 E2E 流程

## 1. 本地开发

要求：Node.js ≥ 22.12、pnpm 10、PostgreSQL 18。

```bash
pnpm install
pnpm --filter @rdw/shared run build
cp apps/api/.env.example apps/api/.env   # 填写 DATABASE_URL / JWT_SECRET / APP_SECRET
pnpm --filter @rdw/api migrate
pnpm --filter @rdw/api seed-init
pnpm --filter @rdw/api create-boss --username boss --password '...' --display-name 'BOSS'
pnpm --filter @rdw/api seed-demo   # 可选：仅开发环境写入演示数据
# 两个终端分别启动：
pnpm dev:api
pnpm --filter @rdw/web dev
```

打开 http://localhost:5173，使用初始化流程创建的 BOSS 账号登录。

> HTTP 不提供初始化入口：`POST /api/init/seed` 仅允许已登录的 config.admin 调用，未初始化时不可用；首位 BOSS 只能通过上面的命令行创建。
>
> 注意：API 主进程不能用 `tsx` 运行——tsx（esbuild）不支持 `emitDecoratorMetadata`，会导致 Nest 依赖注入失效。开发用 `pnpm dev:api`（tsc watch + node --watch），生产用 `pnpm --filter @rdw/api build && pnpm --filter @rdw/api start`。两种方式都会读取 `apps/api/.env`，也可用 `ENV_FILE` 环境变量指定其他路径。

## 2. 测试

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

- 集成测试使用真实 PostgreSQL 18；未配置 `TEST_DATABASE_URL` 时会启动 embedded-postgres。
- Windows 下若系统临时目录 ACL 受限，可设置 `RDW_TEST_PG_BASE_DIR` 到工作区内目录。
- 单个用例：`pnpm --filter @rdw/api test -t "<用例名>"`。
- 测试向量对照见 `docs/testing/vector-coverage.md`。

### E2E（可选）

```bash
# 需先准备独立测试库，并设置 BOSS/角色账号密码
export TEST_DATABASE_URL=postgres://.../rdw_e2e
export E2E_BOSS_USERNAME=boss
export E2E_BOSS_PASSWORD=...
export E2E_ROLE_PASSWORD=...
pnpm e2e -g "roles"
```

`pnpm e2e` 会启动 API（3000）与前端（5173），使用本机 Chrome headless（可用 `CHROME_PATH` 指定），失败截图写入 `tests/e2e/artifacts/`。

## 3. 部署

目标机 Ubuntu 22.04/24.04，安装 Node.js 22、PostgreSQL 18（含 18 版客户端）、NGINX。

```bash
pnpm install --frozen-lockfile
pnpm build
sudo bash deploy/scripts/install.sh
```

随后命令行完成初始化与创建 BOSS（命令与本地一致；不再直接引用 `dist/scripts/*.js`，因为当前构建产物路径未确认）：

```bash
pnpm --filter @rdw/api seed-init
pnpm --filter @rdw/api create-boss --username boss --password '...' --display-name 'BOSS'
```

健康检查、环境变量、备份与回滚详见 `docs/delivery/deployment.md`。部署脚本与目标机校验项（`nginx -t`、`systemd-analyze verify`、`shellcheck`）需在目标机执行。

## 4. 第二台电脑拉取

GitHub 仓库：<https://github.com/Hayden-Lai/rd-workbench>

```bash
git clone https://github.com/Hayden-Lai/rd-workbench.git
cd rd-workbench
pnpm install
```

如果目标机器访问 GitHub 受限，也可以使用离线 bundle：

```bash
git clone rd-workbench.bundle rd-workbench
cd rd-workbench
git log --oneline -5
pnpm install
```

## 5. 文档索引

- `docs/tasks.json`：任务与状态
- `docs/progress.md`：逐任务进展与审核记录
- `docs/requirements.md`：需求与测试向量
- `docs/api/openapi.yaml`：接口契约（由 `docs/api/paths/*.yaml` 合并生成）
- `docs/delivery/deployment.md`：部署交付
- `docs/testing/vector-coverage.md`：测试向量对照
