#!/usr/bin/env bash
# RD Workbench 安装/升级脚本（Ubuntu 22.04/24.04，可重复执行）。
set -euo pipefail

APP_USER=rdworkbench
APP_DIR=/www/devman
UPLOAD_DIR=/www/devman/uploads
API_DIR=/www/devman/api
WEB_DIR=/www/devman/web
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

if [[ $EUID -ne 0 ]]; then
  echo "请使用 root 运行本脚本。" >&2
  exit 1
fi

if ! id -u "$APP_USER" &>/dev/null; then
  useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"
fi

mkdir -p "$APP_DIR" "$UPLOAD_DIR" "$API_DIR" "$WEB_DIR"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 750 "$UPLOAD_DIR"

if [[ -d "$REPO_DIR/apps/api/dist" ]]; then
  cp -ru "$REPO_DIR/apps/api/dist/." "$API_DIR/dist/"
  cp -u "$REPO_DIR/apps/api/package.json" "$API_DIR/package.json"
fi
if [[ -d "$REPO_DIR/apps/web/dist" ]]; then
  cp -ru "$REPO_DIR/apps/web/dist/." "$WEB_DIR/"
fi

if [[ ! -f "$API_DIR/.env" ]]; then
  cp "$REPO_DIR/.env.example" "$API_DIR/.env"
  chmod 640 "$API_DIR/.env"
  chown "$APP_USER:$APP_USER" "$API_DIR/.env"
  echo "已生成 $API_DIR/.env，请填写 DATABASE_URL / JWT_SECRET / APP_SECRET。"
fi

cd "$REPO_DIR"
if [[ -f pnpm-workspace.yaml ]]; then
  pnpm install --prod --filter @rdw/api --ignore-scripts
else
  (cd "$API_DIR" && npm ci --omit=dev)
fi

if [[ -f "$API_DIR/dist/scripts/migrate.js" ]]; then
  (cd "$API_DIR" && node dist/scripts/migrate.js)
else
  pnpm --filter @rdw/api migrate
fi

echo "迁移完成。请运行以下命令创建 BOSS（不会自动执行）："
echo "  cd $API_DIR && node dist/scripts/create-boss.js"

cp "$REPO_DIR/deploy/systemd/rd-workbench-api.service" /etc/systemd/system/
systemctl daemon-reload

cp "$REPO_DIR/deploy/nginx/rd-workbench.conf" /etc/nginx/sites-available/rd-workbench
ln -sf /etc/nginx/sites-available/rd-workbench /etc/nginx/sites-enabled/rd-workbench
if command -v nginx >/dev/null 2>&1; then
  nginx -t
  systemctl reload nginx
fi

systemctl enable --now rd-workbench-api
echo "安装完成：请检查 $API_DIR/.env，并运行 create-boss 创建初始管理员。"
