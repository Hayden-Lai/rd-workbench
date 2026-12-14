# 部署交付说明

目标平台：Ubuntu 22.04/24.04，内网 HTTP，NGINX 静态托管 + 反代 API。

## 1. 目标主机准备

```bash
# Node.js 22 LTS（NodeSource）
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs nginx

# PostgreSQL 18 与 18 版客户端（pgdg 仓库）
sudo apt-get install -y postgresql-18 postgresql-client-18

# pnpm
corepack enable && corepack prepare pnpm@latest --activate
```

创建数据库与用户后，确保 `DATABASE_URL` 可连接。

## 2. 环境变量清单（只列名）

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 连接串 |
| `APP_SECRET` | 应用级加密密钥（≥16 字符） |
| `UPLOAD_DIR` | 上传文件目录，默认 `/www/devman/uploads` |
| `NODE_ENV` | `production` |
| `PORT` | API 端口，默认 `3000` |
| `JWT_SECRET` | 会话签名密钥 |
| `COOKIE_SECURE` | 内网 HTTP 设为 `false` |
| `CORS_ORIGIN` | 允许的前端来源 |
| `LOG_LEVEL` | `info` 等 |
| `TZ` | `Asia/Shanghai` |

`.env.example` 只有占位值，不得提交真实密钥。

## 3. 部署步骤

```bash
pnpm install --frozen-lockfile
pnpm build
sudo bash deploy/scripts/install.sh
```

`install.sh` 依次完成：创建 `rdworkbench` 用户、创建 `/www/devman` 与 `uploads`（750）、复制前后端构建产物、生成 `.env`（不存在时）、安装生产依赖、执行迁移、安装 systemd 单元与 nginx 配置、`systemctl enable --now rd-workbench-api`。

迁移完成后，在服务器上通过命令行完成初始化与创建 BOSS：

```bash
cd /www/devman/api
node dist/scripts/seed-init.js
node dist/scripts/create-boss.js --username boss --password '...' --display-name 'BOSS'
```

HTTP 不提供初始化入口：未初始化时 `/api/init/status` 只展示状态与命令行提示，`POST /api/init/seed` 需要 config.admin 登录后才可调用。

## 4. 健康检查

```bash
curl -fsS http://127.0.0.1:3000/api/health
```

期望 HTTP 200，响应中数据库状态为 `up`。

## 5. 备份

```bash
sudo bash deploy/scripts/backup.sh
# 或手动，pg_dump 必须使用 18 版客户端
pg_dump -U rdworkbench -d rdworkbench -F c -f /www/devman/backups/db_$(date +%Y%m%d_%H%M%S).dump
tar -czf /www/devman/backups/uploads_$(date +%Y%m%d_%H%M%S).tar.gz -C /www/devman uploads
```

数据库与上传目录各保留最近 7 份。

## 6. 回滚

代码回滚与数据回滚分开：

- 代码回滚：重新部署上一版本的 `apps/web/dist` 与 `apps/api/dist`，再 `systemctl restart rd-workbench-api`。
- 数据回滚：`sudo bash deploy/scripts/rollback.sh <db.dump|uploads.tar.gz>`；脚本会先停服务，`pg_restore -c` 或解包上传目录后重启。

## 7. 校验

- 本机无 nginx，需在目标机执行 `nginx -t`。
- 本机无 systemd，需在目标机执行 `systemd-analyze verify rd-workbench-api.service`。
- shell 脚本可用 `shellcheck deploy/scripts/*.sh` 检查（若已安装）。
