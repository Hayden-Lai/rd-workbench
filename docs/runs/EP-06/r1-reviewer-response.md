# EP-06 第 1 轮 reviewer 原始回复（2026-12-15 23:55:27 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-06 迁移基本完成，但存在测试与实现不一致、分页与搜索交互缺陷、以及测试文件改动超出必要范围等问题，需修复后合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "AcceptanceQueueTable.vue 使用 el-table/el-checkbox/el-tag/el-dropdown，EvidenceDialog.vue 使用 el-drawer/el-empty/el-button，RejectDialog.vue 使用 el-dialog/el-form/el-input，AcceptanceView.vue 使用 el-select/el-input/el-pagination/el-skeleton/el-empty/ElMessage。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "AcceptanceView.vue 中 openPassConfirm 和 openBatchConfirm 均调用 confirmAction 进行确认；RejectDialog.vue 中驳回原因必填且至少 5 字，invalid 时确认按钮禁用。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 中已删除所有 BaseModal 引用，未发现 window.confirm/window.prompt/alert 等浏览器弹框。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "检查结果中 lint、typecheck、test、build 均通过；已有测试用例名未删除（batch exclude notice、pass confirmation、reject reason、acceptance api request body 等均保留）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/views/AcceptanceView.vue",
      "issue": "分页与搜索/状态筛选交互不一致：搜索框和状态筛选只作用于当前页的 items（visibleItems 基于已加载的 items 过滤），但分页 total 来自后端。当用户在第 2 页搜索时，若匹配项在第 1 页，会显示空列表但分页仍显示有数据；切换状态时 page 重置为 1 但搜索关键字未清空，可能导致空结果。",
      "fix": "搜索应触发后端查询（将 keyword 传给 getQueue）或至少在前端过滤时同步调整分页逻辑；状态切换时清空 search 或明确搜索范围。若规格未要求搜索，建议移除搜索框或改为后端筛选。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/acceptance/acceptance.spec.ts",
      "issue": "测试文件改动超出必要范围：新增了大量辅助函数（selectAll、openMoreMenu、findDropdownItem 等）和多个新测试用例（permission、overdue highlight、batch pass confirmation 等），且修改了原有测试的断言逻辑（如 batch exclude notice 中删除了 '已排除 2 项自己的任务' 断言）。任务卡要求'已有用例不删'，但未授权新增测试用例或大幅重构测试。",
      "fix": "保留原有测试用例的断言和结构，仅调整因 UI 迁移（如按钮变为下拉菜单）而必须修改的选择器；新增测试用例应最小化或移出本任务范围。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "asQueueItem 使用类型断言 `value as AcceptanceQueueItem`，违反'不用大范围类型断言'的规则。el-table 的 row 类型应为 any（Element Plus 默认），但项目要求避免 any，此处应通过泛型或类型守卫处理。",
      "fix": "使用 el-table 的泛型支持（如 `<el-table :data=\"items\" ...>` 配合 `#default=\"{ row }: { row: AcceptanceQueueItem }\"`）或定义类型守卫函数，避免直接断言。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "todayDate 使用 `new Date().toISOString().slice(0, 10)` 计算逾期，但 dueAt 可能是带时区的 ISO 字符串，直接字符串比较可能因时区导致误判。",
      "fix": "使用 Date 对象比较或统一时区处理，确保逾期判断准确。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/AcceptanceView.vue",
      "issue": "ElMessage 在测试中未 mock，可能导致测试输出警告或依赖全局样式。",
      "fix": "在测试中 mock ElMessage 或使用 vi.mock('element-plus') 隔离。"
    }
  ]
}