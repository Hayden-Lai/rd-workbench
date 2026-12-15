# 审核报告 PRJ-04B PRJ-04B 前置任务设置与甘特数据接口

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.4778
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　projects-gantt 测试 9 个失败，根因是权限装饰器缺失导致所有请求返回 403；实现代码基本符合规格，但必须修复权限与测试失败。
### P0（1）
- `apps/api/src/modules/projects/projects.controller.ts` 新增的 gantt 与 setPredecessor 路由未添加 @RequirePerm 装饰器，导致所有请求返回 403，projects-gantt 测试 9 个失败。 → 在 gantt 方法上添加 @RequirePerm('project.view')，在 setPredecessor 方法上添加 @RequirePerm('project.edit')（或按规格第 10 节修正的权限码）。
### P1（1）
- `apps/api/src/modules/projects/projects.service.ts` setTaskPredecessor 中 project_status 检查使用 'active'，但规格可能要求 'active' 或 'paused' 等状态；需确认规格第 10 节修正。 → 对照规格第 10 节修正，确认允许的项目状态集合。
### P2（1）
- `apps/api/src/modules/projects/projects.repository.ts` FIND_PREDECESSOR_CYCLE_SQL 中递归 CTE 的深度限制为 60，可能不足以覆盖大型项目。 → 可考虑移除深度限制或增大限制，但需评估性能影响。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- projects-gantt：❌ 失败
- projects-read：✅ 通过
- projects-members：✅ 通过
- openapi projects：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### projects-gantt
```
【关键报错行】
× projects gantt > 设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2 42ms
     → expected 403 to be 200 // Object.is equality
   × projects gantt > 清除前置 → null 6ms
   × projects gantt > 跨项目前置 → 400 4ms
     → expected 403 to be 400 // Object.is equality
   × projects gantt > 自身 → 400 3ms
   × projects gantt > A→B 后再设 B→A 成环 → 400 4ms
   × projects gantt > lag 6 → 400 3ms
   × projects gantt > 非成员 → 404 3ms
     → expected 403 to be 404 // Object.is equality
   × projects gantt > gantt 不含 cancelled 任务 3ms
   × projects gantt > 组长只读可看 gantt 3ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 9 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/projects-gantt.spec.ts > projects gantt > 设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2
AssertionError: expected 403 to be 200 // Object.is equality
- Expected
 FAIL  test/projects-gantt.spec.ts > projects gantt > 清除前置 → null
 FAIL  test/projects-gantt.spec.ts > projects gantt > 跨项目前置 → 400
AssertionError: expected 403 to be 400 // Object.is equality
    377|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > 自身 → 400
    391|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > A→B 后再设 B→A 成环 → 400
 FAIL  test/projects-gantt.spec.ts > projects gantt > lag 6 → 400
    433|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > 非成员 → 404
AssertionError: expected 403 to be 404 // Object.is equality
 FAIL  test/projects-gantt.spec.ts > projects gantt > gantt 不含 cancelled 任务
 FAIL  test/projects-gantt.spec.ts > projects gantt > 组长只读可看 gantt
 Test Files  1 failed (1)
      Tests  9 failed | 2 passed (11)
【输出末尾】
 FAIL  test/projects-gantt.spec.ts > projects gantt > 清除前置 → null
 FAIL  test/projects-gantt.spec.ts > projects gantt > 跨项目前置 → 400
AssertionError: expected 403 to be 400 // Object.is equality
    377|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > 自身 → 400
    391|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > A→B 后再设 B→A 成环 → 400
 FAIL  test/projects-gantt.spec.ts > projects gantt > lag 6 → 400
    433|     expect(body.code).toBe('VALIDATION_FAILED');
 FAIL  test/projects-gantt.spec.ts > projects gantt > 非成员 → 404
AssertionError: expected 403 to be 404 // Object.is equality
 FAIL  test/projects-gantt.spec.ts > projects gantt > gantt 不含 cancelled 任务
 FAIL  test/projects-gantt.spec.ts > projects gantt > 组长只读可看 gantt
 Test Files  1 failed (1)
      Tests  9 failed | 2 passed (11)
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "测试文件全部跳过（11 skipped）导致 D2 未满足，且 lint 有 2 个 error（未使用变量）导致 D5 未满足；需修复测试跳过根因与 lint 错误。", "checks": {"lint": false, "typecheck": true, "test": true, "build": true, "projects-gantt": false, "projects-read": true, "projects-members": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-04B/r0-backend-2-prompt.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "projects-gantt 测试因测试数据插入 permission 表时使用了不存在的 name 列而全部跳过，D2 未满足；实现代码本身基本符合规格，但测试失败根因必须修复。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects-gantt": false, "projects-read": true, "projects-members": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-04B/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r0-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-04B/r1-backend-2-prompt.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "projects-gantt 测试因 period 表 status 非空约束失败（11 个用例全部跳过），D2 未满足；实现代码本身基本符合规格，但测试数据插入必须修复。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects-gantt": false, "projects-read": true, "projects-members": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-04B/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r0-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-04B/r1-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r1-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-04B/r2-backend-2-prompt.md：v-html", "docs/runs/P
- 第 3 轮：{"verdict": "needs_changes", "summary": "projects-gantt 测试 9 个失败，根因是权限装饰器缺失导致所有请求返回 403；实现代码基本符合规格，但必须修复权限与测试失败。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "projects-gantt": false, "projects-read": true, "projects-members": true, "openapi projects": true}, "violations": [], "scan": ["docs/runs/PRJ-04B/r0-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r0-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-04B/r1-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r1-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-04B/r2-backend-2-prompt.md：v-html", "docs/runs/PRJ-04B/r2-backe

## 改动文件
```
.../src/modules/projects/projects.controller.ts    |    30 +
 apps/api/src/modules/projects/projects.dto.ts      |    16 +
 .../src/modules/projects/projects.repository.ts    |   176 +
 apps/api/src/modules/projects/projects.service.ts  |   142 +
 apps/api/test/projects-gantt.spec.ts               |   508 +
 docs/api/paths/projects.yaml                       |   180 +
 docs/runs/LIVE.md                                  |     3 +
 docs/runs/PRJ-04B/r0-backend-2-prompt.md           |  8602 ++++++++++++
 docs/runs/PRJ-04B/r0-backend-2-response.md         |  5758 ++++++++
 docs/runs/PRJ-04B/r0-reviewer-2-prompt.md          |  4699 +++++++
 docs/runs/PRJ-04B/r0-reviewer-2-response.md        |    66 +
 docs/runs/PRJ-04B/r1-backend-2-prompt.md           | 13465 ++++++++++++++++++
 docs/runs/PRJ-04B/r1-backend-2-response.md         |  5625 ++++++++
 docs/runs/PRJ-04B/r1-reviewer-2-prompt.md          |  4672 +++++++
 docs/runs/PRJ-04B/r1-reviewer-2-response.md        |    42 +
 docs/runs/PRJ-04B/r2-backend-2-prompt.md           | 13515 ++++++++++++++++++
 docs/runs/PRJ-04B/r2-backend-2-response.md         |   753 ++
 docs/runs/PRJ-04B/r2-reviewer-2-prompt.md          |  4667 +++++++
 docs/runs/PRJ-04B/r2-reviewer-2-response.md        |     3 +
 docs/runs/PRJ-04B/r3-backend-2-prompt.md           | 13518 +++++++++++++++++++
 docs/runs/PRJ-04B/r3-backend-2-response.md         |   557 +
 21 files changed, 76997 insertions(+)
```
