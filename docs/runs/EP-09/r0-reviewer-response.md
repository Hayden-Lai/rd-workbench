# EP-09 第 0 轮 reviewer 原始回复（2026-12-15 20:04:07 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 lint/typecheck/test 均失败，且存在超范围写入 docs/runs/EP-09/r0-frontend-prompt.md，DoD 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-tabs 包裹计划/任务两个页签，计划内容在 MyPlanTab.vue 中实现。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyPlanTab.vue 使用 confirmAction 二次确认，异议对话框校验 ≥10 字，未使用 prompt/confirm。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 中 TaskList.vue、TaskBoard.vue 等任务页签组件未修改。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 报错未使用变量 wip；typecheck 报错 @rdw/shared 模块找不到及 afterEach 未定义；test 报错 afterEach is not defined。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "lint 失败：变量 wip 被赋值但从未使用。",
      "fix": "删除未使用的 wip 计算属性及相关导入（WipHint 已移除）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.spec.ts",
      "issue": "test 失败：afterEach 未从 vitest 导入，导致 ReferenceError。",
      "fix": "在 import 语句中添加 afterEach：`import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';`"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.spec.ts",
      "issue": "typecheck 失败：多个文件报 Cannot find module '@rdw/shared'，包括本任务修改的 MyWorkView.spec.ts。",
      "fix": "检查 packages/shared 是否已构建或 tsconfig 路径别名配置是否正确；若为环境问题需在任务卡中说明，但当前检查失败必须修复。"
    },
    {
      "level": "P0",
      "file": "docs/runs/EP-09/r0-frontend-prompt.md",
      "issue": "超范围写入：该文件不在允许写入范围内，且为流水线自动生成物。",
      "fix": "删除该文件，确保只提交允许范围内的四个文件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "硬编码文案「版本 v2」及「发票回传签名算法从 2.0 人天收束为 1.0」与设计稿/业务数据无关，属于写死内容。",
      "fix": "移除硬编码版本号和具体变更描述，改为从 plan 数据动态获取或使用通用文案。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "使用 `new Date()` 获取当前月份，违反 AGENTS.md 中业务代码不得直接 new Date() 的规则（前端虽无 Clock 注入，但应避免直接使用）。",
      "fix": "若前端无 Clock 机制，至少将 currentMonth 逻辑集中到工具函数并注明；或按项目约定处理。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "多个功能按钮（导出、版本差异、变更记录、新建任务）仅显示「开发中」提示，可能不符合设计稿预期。",
      "fix": "确认设计稿是否要求这些功能可用；若为占位，建议在 concerns 中说明。"
    }
  ]
}