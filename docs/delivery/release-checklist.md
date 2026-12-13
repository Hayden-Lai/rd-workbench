# 发布检查清单

## 发布前

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` 全绿
- [ ] `node scripts/openapi-merge.mjs --check` 与 `pnpm check:contract` 通过
- [ ] `node scripts/security/scan.mjs` 通过（`pnpm audit` 需联网复核）
- [ ] 迁移脚本已在预发库按顺序执行，`docs/architecture/data-model.md` 与迁移一致
- [ ] 备份已完成：`deploy/scripts/backup.sh`，db dump 与 uploads 包可读
- [ ] `.env` 中 `APP_SECRET`、`JWT_SECRET` 已替换，`COOKIE_SECURE` 与部署协议一致
- [ ] 目标机 `nginx -t`、`systemd-analyze verify rd-workbench-api.service` 通过
- [ ] shell 脚本经 `shellcheck deploy/scripts/*.sh` 检查
- [ ] E2E（monthly loop / cross month / roles）在独立测试库通过

## 发布后

- [ ] `curl -fsS http://127.0.0.1:3000/api/health` 返回 200 且数据库 up
- [ ] BOSS 可登录、初始化状态正确，普通角色菜单与权限符合矩阵
- [ ] 抽查审计日志：登录失败、用户/角色/参数变更、结算发布、AI 配置均有记录
- [ ] AI 总开关默认关闭；未配置 Key 的服务商不可启用
- [ ] 上传目录权限 750、属主 rdworkbench

## 回滚

- 代码：重新部署上一版本 `apps/api/dist` 与 `apps/web/dist`，重启 `rd-workbench-api`
- 数据：`deploy/scripts/rollback.sh <db.dump|uploads.tar.gz>`
