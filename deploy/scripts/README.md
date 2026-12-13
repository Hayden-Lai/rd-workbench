# 部署脚本

| 脚本 | 用途 |
| --- | --- |
| `install.sh` | 创建专用用户与目录、复制构建产物、安装生产依赖、执行迁移、安装 systemd 单元与 nginx 配置并启动服务；可重复执行。 |
| `backup.sh` | 使用 `pg_dump` 备份数据库并打包上传目录，各保留最近 7 份。 |
| `rollback.sh` | 停止服务后恢复数据库 dump 或上传目录压缩包，再启动服务；代码回滚需重新部署旧版本产物。 |

## 使用顺序

```bash
sudo bash deploy/scripts/install.sh
sudo bash deploy/scripts/backup.sh
sudo bash deploy/scripts/rollback.sh /www/devman/backups/db_20261214_090000.dump
```

脚本需在仓库根目录或任意目录以 root 执行；`install.sh` 会按脚本位置推导仓库根目录。
