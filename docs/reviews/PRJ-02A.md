# 审核报告 PRJ-02A PRJ-02A 项目模块骨架、访问权限判定与只读接口（列表、详情）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.8115
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。
### P0（1）
- `apps/api/src/modules/projects/projects.repository.ts` escapeLike 方法未转义反斜杠，且 LIKE 模式使用 ESCAPE '!' 但未处理用户输入中的 '!' 与反斜杠组合，可能导致通配符注入或转义绕过。 → 在 escapeLike 中先转义反斜杠，再转义 '!'、'%'、'_'，例如：value.replace(/\\/g, '!!').replace(/[!%_]/g, (match) => `!${match}`)。
### P1（1）
- `apps/api/src/modules/projects/projects.service.ts` 列表接口 toSummary 未返回 show_points 字段，与 OpenAPI 契约（projects.yaml 中 project_summary 包含 show_points）不一致。 → 在 toSummary 返回对象中添加 show_points: access.show_points。
### P2（0）
- 无

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- projects read：✅ 通过
- openapi projects：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "实现基本符合规格，但 D5 契约检查失败（projects 路由在 openapi.yaml 中缺失），且列表接口未按 ADR-0006 返回分页字段，存在 P0/P1 问题。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects read": true, "openapi projects": false}, "violations": [], "scan": ["docs/runs/PRJ-02A/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-product-prompt.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "实现基本符合规格，但 D5 契约检查失败（projects 路由在 openapi.yaml 中缺失），且列表接口未按 ADR-0006 返回分页字段，存在 P0/P1 问题。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects read": true, "openapi projects": false}, "violations": [], "scan": ["docs/runs/PRJ-02A/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-product-prompt.md：v-html", "docs/runs/PRJ-02A/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-02A/r1-backend-2-prompt.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects read": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-02A/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-02A/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-02A/r1-backend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-product-prompt.md：v-html", "docs/runs/PRJ-02A/r1-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-02A/r2-backend-prompt.md：v-html", "docs/runs/PRJ-02A/r
- 第 3 轮：{"verdict": "needs_changes", "summary": "实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects read": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-02A/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-02A/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-02A/r1-backend-2-prompt.md：v-html", "docs/runs/PRJ-02A/r1-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-02A/r2-backend-prompt.md：v-html", "docs/runs/PRJ-02A/r2-backend-response.md：v-html", "docs/runs/PRJ-05B

## 改动文件
```
apps/api/src/app.module.ts                         |    2 +
 apps/api/src/modules/projects/project-access.ts    |  100 +
 .../src/modules/projects/projects.controller.ts    |   36 +
 apps/api/src/modules/projects/projects.dto.ts      |   22 +
 apps/api/src/modules/projects/projects.module.ts   |   18 +
 .../src/modules/projects/projects.repository.ts    |  486 ++
 apps/api/src/modules/projects/projects.service.ts  |  148 +
 apps/api/test/projects-read.spec.ts                |  501 ++
 docs/api/paths/projects.yaml                       |  253 +
 docs/runs/LIVE.md                                  |    3 +
 docs/runs/PRJ-02A/r0-backend-2-prompt.md           | 5502 +++++++++++++++
 docs/runs/PRJ-02A/r0-backend-2-response.md         | 4478 ++++++++++++
 docs/runs/PRJ-02A/r0-reviewer-prompt.md            | 4730 +++++++++++++
 docs/runs/PRJ-02A/r0-reviewer-response.md          |    3 +
 docs/runs/PRJ-02A/r1-backend-2-prompt.md           | 7156 +++++++++++++++++++
 docs/runs/PRJ-02A/r1-backend-2-response.md         | 1277 ++++
 docs/runs/PRJ-02A/r1-reviewer-2-prompt.md          | 4732 +++++++++++++
 docs/runs/PRJ-02A/r1-reviewer-2-response.md        |   53 +
 docs/runs/PRJ-02A/r2-backend-prompt.md             | 7220 ++++++++++++++++++++
 docs/runs/PRJ-02A/r2-backend-response.md           | 2241 ++++++
 docs/runs/PRJ-02A/r2-reviewer-prompt.md            | 4715 +++++++++++++
 docs/runs/PRJ-02A/r2-reviewer-response.md          |    3 +
 docs/runs/PRJ-02A/r3-backend-prompt.md             | 7196 +++++++++++++++++++
 docs/runs/PRJ-02A/r3-backend-response.md           | 1038 +++
 docs/runs/PRJ-02B/r0-product-prompt.md             | 1914 ++++++
 docs/runs/PRJ-02B/r0-product-response.md           |  741 ++
 docs/runs/PRJ-02C/r0-product-prompt.md             | 1916 ++++++
 docs/runs/PRJ-02C/r0-product-response.md           |  784 +++
 docs/runs/PRJ-03A/r0-product-prompt.md             | 4234 ++++++++++++
 docs/runs/PRJ-03A/r0-product-response.md           |  817 +++
 docs/runs/PRJ-03B/r0-product-prompt.md             | 4233 ++++++++++++
 docs/runs/PRJ-03B/r0-product-response.md           |  975 +++
 docs/runs/PRJ-04A/r0-product-prompt.md             | 4474 ++++++++++++
 docs/runs/PRJ-04A/r0-product-response.md           | 1033 +++
 docs/runs/PRJ-04B/r0-product-prompt.md             | 4230 ++++++++++++
 docs/runs/PRJ-04B/r0-product-response.md           |  818 +++
 docs/runs/PRJ-05B/r0-product-prompt.md             | 3820 +++++++++++
 docs/runs/PRJ-05B/r0-product-response.md           |  835 +++
 38 files changed, 82737 insertions(+)
```
