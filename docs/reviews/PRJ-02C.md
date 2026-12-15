# 审核报告 PRJ-02C PRJ-02C 项目成员管理、下拉选项与项目任务列表接口

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.6287
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。
### P0（1）
- `apps/api/src/modules/projects/projects.controller.ts` 静态路由 member-options 和 options 声明在参数路由 :id 之后，会被 :id 路由遮蔽，导致 GET /api/projects/member-options 和 GET /api/projects/options 永远无法匹配到正确的 handler。 → 将 @Get('member-options') 和 @Get('options') 两个路由声明移动到 @Get(':id') 之前。
### P1（1）
- `apps/api/src/modules/projects/projects.controller.ts` GET /projects/:id/tasks 路由缺少 @RequirePerm('project.view') 装饰器，未登录用户可能绕过权限校验。 → 在 projectTasks 方法上添加 @RequirePerm('project.view')。
### P2（0）
- 无

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- projects-members：✅ 通过
- projects-read：✅ 通过
- projects-write：✅ 通过
- openapi projects：✅ 通过

## 各轮记录
- 第 0 轮：{"error": "无文件块", "meta": {}}
- 第 1 轮：{"verdict": "needs_changes", "summary": "功能与测试基本符合规格，但 lint 与 typecheck 失败（D5 未满足），需修复未使用变量与可能 undefined 的访问。", "checks": {"lint": false, "typecheck": false, "test": true, "build": true, "projects-members": true, "projects-read": true, "projects-write": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-02C/r0-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r1-backend-prompt.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects-members": true, "projects-read": true, "projects-write": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-02C/r0-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r1-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r1-reviewer-prompt.md：v-html", "docs/runs/PRJ-02C/r2-backend-prompt.md：v-html"]}
- 第 3 轮：{"verdict": "needs_changes", "summary": "PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects-members": true, "projects-read": true, "projects-write": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-02C/r0-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r1-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r1-reviewer-prompt.md：v-html", "docs/runs/PRJ-02C/r2-backend-prompt.md：v-html", "docs/runs/PRJ-02C/r2-reviewer-prompt.md：v-html", "docs/runs/PRJ-02C/r3-backend-prompt.md

## 改动文件
```
.../src/modules/projects/projects.controller.ts    |    49 +
 apps/api/src/modules/projects/projects.dto.ts      |    16 +
 .../src/modules/projects/projects.repository.ts    |   233 +
 apps/api/src/modules/projects/projects.service.ts  |   161 +
 apps/api/test/projects-members.spec.ts             |   469 +
 docs/api/paths/projects.yaml                       |   387 +
 docs/runs/LIVE.md                                  |     3 +
 docs/runs/PRJ-02C/r0-backend-prompt.md             |  7151 ++++++++++++
 docs/runs/PRJ-02C/r0-backend-response.md           |   567 +
 docs/runs/PRJ-02C/r1-backend-prompt.md             |  7154 ++++++++++++
 docs/runs/PRJ-02C/r1-backend-response.md           |  4759 ++++++++
 docs/runs/PRJ-02C/r1-reviewer-prompt.md            |  4681 ++++++++
 docs/runs/PRJ-02C/r1-reviewer-response.md          |    48 +
 docs/runs/PRJ-02C/r2-backend-prompt.md             | 11271 +++++++++++++++++++
 docs/runs/PRJ-02C/r2-backend-response.md           |   588 +
 docs/runs/PRJ-02C/r2-reviewer-prompt.md            |  4644 ++++++++
 docs/runs/PRJ-02C/r2-reviewer-response.md          |    48 +
 docs/runs/PRJ-02C/r3-backend-prompt.md             | 11230 ++++++++++++++++++
 docs/runs/PRJ-02C/r3-backend-response.md           |  3340 ++++++
 19 files changed, 56799 insertions(+)
```
