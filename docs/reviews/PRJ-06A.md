# 审核报告 PRJ-06A PRJ-06A 甘特图页签（只读，frappe-gantt 1.4.0）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.4473
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。
### P0（2）
- `apps/web/package.json` 新增依赖 frappe-gantt 1.4.0 但 pnpm-lock.yaml 未更新，导致 build 失败（ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL）。 → 运行 pnpm install 更新 pnpm-lock.yaml，确保 frappe-gantt 1.4.0 被正确安装并锁定。
- `apps/web/src/views/projects/ProjectGantt.vue` 测试失败：多个 API 测试失败（dashboard、content-core、acceptance、content-scope、support-tier、period-ensure、work-types-options），需确认是否与本任务相关。 → 检查这些失败是否由本任务引入；若为既有失败，需在任务卡中说明或修复；若为本任务引入，需修复相关代码。
### P1（2）
- `apps/web/src/views/projects/ProjectGantt.vue` 组件中使用了 dayjs().format('YYYY-MM-DD') 获取今天日期，但根规则要求业务代码不得直接 new Date()/Date.now()，应通过 Clock 注入。 → 将 today 作为 prop 从父组件传入（已在 ProjectDetailView.vue 中实现），但 ProjectGantt.vue 内部不应直接使用 dayjs()；确保所有日期获取都通过 props 或 Clock。
- `apps/web/src/views/projects/ProjectGantt.vue` destroyGantt 方法中注释称 frappe-gantt 1.4.0 未提供公开 destroy 方法，但清空容器可能无法完全释放事件监听器，存在内存泄漏风险。 → 确认 frappe-gantt 1.4.0 是否有 destroy 方法；若有则调用，否则需手动移除事件监听器或使用其他清理方式。
### P2（3）
- `apps/web/src/views/projects/ProjectGantt.vue` 组件中使用了 el-radio-button 的 value 属性，但 Element Plus 2.14.9 中应使用 label 属性（value 已废弃）。 → 将 el-radio-button 的 value 属性改为 label 属性，避免未来版本兼容性问题。
- `apps/web/src/views/projects/ProjectGantt.vue` 组件中使用了 el-alert 的 title 属性直接显示错误信息，但错误信息可能包含 HTML 特殊字符，存在 XSS 风险。 → 使用 el-alert 的默认插槽或对错误信息进行转义后再显示。
- `apps/web/src/views/projects/ProjectGantt.vue` 组件中使用了 el-empty 的 description 属性，但未提供自定义插槽，可能无法满足规格中的空状态要求。 → 根据规格要求，使用 el-empty 的默认插槽或自定义空状态内容。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：❌ 失败

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 278ms
apps/api test: 2026-12-16 03:59:53.151 CST [3521803] ERROR:  null value in column "type" of relation "org_unit" violates not-null constraint
apps/api test: 2026-12-16 03:59:53.151 CST [3521803] DETAIL:  Failing row contains (1, null, content-delete-team, null, null, 2026-12-16 03:59:53.151593+08, 2026-12-16 03:59:53.151593+08).
apps/web test:    ✓ new task field errors > 页面打开时不显示必填错误，点击提交后显示  305ms
apps/web test:    ✓ new task field errors > 填写必填字段后错误消失  450ms
apps/api test:  ❯ test/dashboard.spec.ts (4 tests | 1 failed) 1741ms
apps/api test:    × dashboard tasks > 默认按逾期→截止日→优先级排序，并按数据范围过滤 20ms
apps/api test:      → expected [ '2026-12-10', '2026-12-15', …(1) ] to deeply equal [ '2026-12-15', '2026-12-10', …(1) ]
apps/api test:  ❯ test/content-core.spec.ts (5 tests | 1 failed) 1744ms
apps/api test:    × content permissions > self 只看自己，all 看全部 45ms
apps/api test:      → expected false to be true // Object.is equality
apps/api test:  ❯ test/acceptance.spec.ts (7 tests | 2 failed) 1751ms
apps/api test:    × acceptance empty body > accept 不带 body、带 {} 都返回 200 且任务变 accepted 22ms
apps/api test:      → expected 422 to be 200 // Object.is equality
apps/api test:    × acceptance empty body > reject 带/不带 reason 的行为符合现有规则，非法 reason 仍 422 12ms
apps/api test:  ❯ test/content-scope.spec.ts (11 tests | 2 failed) 1752ms
apps/api test:    × content scope > mgr 团队范围看到 T 下属成员提交或协作的需求 21ms
apps/api test:      → expected [ 1, 2, 3, 4, 5 ] to deeply equal [ 1, 2, 3, 5 ]
apps/api test:    × content scope > 团队范围越权详情返回 404 12ms
apps/api test:      → expected 200 to be 404 // Object.is equality
apps/api test:  ❯ test/support-tier.spec.ts (18 tests | 7 failed) 2379ms
apps/api test:    × support tiers > S1 免批生成 B 类任务 3 分 153ms
apps/api test:      → expected 400 to be 200 // Object.is equality
apps/api test:    × support tiers > S2 需经理审批，审批通过生成 B 类任务 7 分 46ms
apps/api test:    × support tiers > S2L 全验不审批生成 B 类任务 13 分 43ms
apps/api test:    × support tiers > 档位分与任务分一致 2ms
apps/api test:      → expected NaN to be greater than 0
apps/api test:    × support no double count > 同一问题重复提单不重复计分 29ms
apps/api test:      → expected null not to be null
apps/api test:    × support no double count > 项目支持转 A 类 20 分后原单只保留确认 40ms
apps/api test:      → expected undefined to be 'cancelled' // Object.is equality
apps/api test:    × low support month flag > B 类支持单计分总和大于等于 5 时不返回保底标记 45ms
apps/api test:      → expected true to be false // Object.is equality
apps/api test:  ❯ test/period-ensure.spec.ts (4 tests | 1 failed) 272ms
apps/api test:    × period ensure > POST /api/periods 两次创建同一月份只产生一行，第二次 created=false 18ms
apps/api test:  ❯ test/work-types-options.spec.ts (4 tests | 1 failed) 3360ms
apps/api test:    × work type options > options 返回 dod_template 表中的默认 DoD，且不再引用 work_type.dod_template 列 575ms
apps/api test:      → expected [ { deliverable: '需求说明', …(2) } ] to deeply equal [ { deliverable: '需求说明', …(2) }, …(1) ]
apps/web 
```
### build
```
【关键报错行】
apps/web build: ✗ Build failed in 7.14s
apps/web build: error during build:
apps/web build: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 build: `vite build`
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】
apps/web build:     at Object.handler (file:///workspace/projects/rd-workbench/node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:33956:13)
apps/web build:     at file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:24778:40
apps/web build:     at async PluginDriver.hookFirstAndGetPlugin (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:24660:28)
apps/web build:     at async resolveId (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:23112:26)
apps/web build:     at async ModuleLoader.resolveId (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:23554:15)
apps/web build:     at async Object.resolveId (file:///workspace/projects/rd-workbench/node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:4154:21)
apps/web build:     at async PluginDriver.hookFirstAndGetPlugin (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:24660:28)
apps/web build:     at async resolveId (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:23112:26)
apps/web build:     at async ModuleLoader.resolveId (file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:23554:15)
apps/web build:     at async file:///workspace/projects/rd-workbench/node_modules/.pnpm/rollup@4.70.2/node_modules/rollup/dist/es/shared/node-entry.js:23876:50
apps/web build: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 build: `vite build`
Exit status 1
 ELIFECYCLE  Command failed with exit code 1.
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "PRJ-06A 前端甘特图实现基本符合规格，但存在 build 失败（frappe-gantt 依赖未安装/锁文件未更新）和测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），以及若干 P1 问题需修复。", "checks": {"lint": true, "typecheck": true, "test": false, "build": false}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectGantt.spec.ts：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-06A/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-response.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。", "checks": {"lint": true, "typecheck": true, "test": false, "build": false}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectGantt.spec.ts：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-06A/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-response.md：v-html", "docs/runs/PRJ-06A/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-0
- 第 2 轮：{"verdict": "needs_changes", "summary": "PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。", "checks": {"lint": true, "typecheck": true, "test": false, "build": false}, "violations": [], "scan": ["docs/runs/PRJ-06A/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-06A/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-06A/r0-frontend-response.md：v-html", "docs/runs/PRJ-06A/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-06A/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-06A/r1-fronten
- 第 3 轮：{"error": "无文件块", "meta": {}}

## 改动文件
```
apps/web/package.json                             |     1 +
 apps/web/src/api/projects.ts                      |    33 +
 apps/web/src/types/frappe-gantt.d.ts              |    32 +
 apps/web/src/views/projects/ProjectDetailView.vue |    25 +-
 apps/web/src/views/projects/ProjectGantt.spec.ts  |   258 +
 apps/web/src/views/projects/ProjectGantt.vue      |   223 +
 apps/web/src/views/projects/gantt-mapping.spec.ts |   191 +
 apps/web/src/views/projects/gantt-mapping.ts      |    89 +
 docs/runs/LIVE.md                                 |     2 +
 docs/runs/PRJ-06A/r0-frontend-prompt.md           |  7988 +++++++++++++++
 docs/runs/PRJ-06A/r0-frontend-response.md         |  3665 +++++++
 docs/runs/PRJ-06A/r0-reviewer-prompt.md           |  4914 +++++++++
 docs/runs/PRJ-06A/r0-reviewer-response.md         |    74 +
 docs/runs/PRJ-06A/r1-frontend-prompt.md           | 10690 +++++++++++++++++++
 docs/runs/PRJ-06A/r1-frontend-response.md         |  2394 +++++
 docs/runs/PRJ-06A/r1-reviewer-prompt.md           |  4915 +++++++++
 docs/runs/PRJ-06A/r1-reviewer-response.md         |    74 +
 docs/runs/PRJ-06A/r2-frontend-prompt.md           | 10705 ++++++++++++++++++++
 docs/runs/PRJ-06A/r2-frontend-response.md         |  1214 +++
 19 files changed, 47484 insertions(+), 3 deletions(-)
```
