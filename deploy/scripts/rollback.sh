#!/usr/bin/env bash
# RD Workbench 数据回滚：$1 为 db dump 或 uploads tar.gz。
# 代码回滚请重新部署旧版本构建产物，本脚本不处理代码。
set -euo pipefail

DB_NAME=rdworkbench
DB_USER=rdworkbench
UPLOAD_DIR=/www/devman/uploads

if [[ $# -ne 1 ]]; then
  echo "用法：$0 <backup.dump|uploads.tar.gz>" >&2
  exit 1
fi
BACKUP_FILE="$1"
if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "备份文件不存在：$BACKUP_FILE" >&2
  exit 1
fi

systemctl stop rd-workbench-api

case "$BACKUP_FILE" in
  *.dump)
    pg_restore -U "$DB_USER" -d "$DB_NAME" -c "$BACKUP_FILE"
    ;;
  *.tar.gz)
    tar -xzf "$BACKUP_FILE" -C "$(dirname "$UPLOAD_DIR")"
    ;;
  *)
    echo "无法识别的备份类型：$BACKUP_FILE" >&2
    systemctl start rd-workbench-api
    exit 1
    ;;
esac

systemctl start rd-workbench-api
echo "回滚完成：$BACKUP_FILE"
