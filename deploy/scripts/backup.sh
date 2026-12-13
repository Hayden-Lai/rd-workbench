#!/usr/bin/env bash
# RD Workbench 数据库与上传目录备份（保留最近 7 份）。
set -euo pipefail

BACKUP_DIR=/www/devman/backups
DB_NAME=rdworkbench
DB_USER=rdworkbench
UPLOAD_DIR=/www/devman/uploads

mkdir -p "$BACKUP_DIR"

# pg_dump 需 18 版客户端：目标机安装 postgresql-client-18。
pg_dump -U "$DB_USER" -d "$DB_NAME" -F c \
  -f "$BACKUP_DIR/db_$(date +%Y%m%d_%H%M%S).dump"

tar -czf "$BACKUP_DIR/uploads_$(date +%Y%m%d_%H%M%S).tar.gz" \
  -C "$(dirname "$UPLOAD_DIR")" "$(basename "$UPLOAD_DIR")"

# 分别保留最近 7 份数据库与上传备份。
ls -t "$BACKUP_DIR"/db_*.dump 2>/dev/null | tail -n +8 | xargs -r rm -f
ls -t "$BACKUP_DIR"/uploads_*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm -f

echo "备份完成：$BACKUP_DIR"
