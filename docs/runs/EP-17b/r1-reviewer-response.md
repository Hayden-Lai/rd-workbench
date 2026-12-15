# EP-17b 第 1 轮 reviewer 原始回复（2026-12-16 01:30:52 北京时间）

{
  "verdict": "approved",
  "summary": "EP-17b 最小修改符合 DoD：typecheck 与全量 test 均通过，测试只统计可见下拉项，未越界、未用 any/@ts-ignore、未 stub Teleport。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "检查结果 typecheck 通过；diff 中 Vue 文件将事件回调参数改为 unknown 并用类型守卫收窄，消除模板泛型/类型不匹配错误。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "WorkTypesView.spec.ts 的 visibleDropdownItems 增加 isPopperVisible 过滤，clickRowMore 改为 waitForVisibleDropdownItems；检查结果 test 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/OrgUnitsView.vue",
      "issue": "isOrgUnitRow 类型守卫只校验 id/depth/name/type，未校验 OrgUnit 其余字段（parentId、leaderUserId、leaderName），后续 openAssign/openRename 使用这些字段时理论上可能拿到不完整对象。",
      "fix": "可补充 parentId/leaderUserId/leaderName 的类型检查，或保持现状（当前数据源为内部 rows，风险极低），进 backlog。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/WorkTypesView.vue",
      "issue": "isWorkType 类型守卫未校验 dodTemplate 字段，但当前 handleCommand 分支不访问 dodTemplate，风险低。",
      "fix": "如需更严格可补充 dodTemplate 数组校验，非本轮必须。"
    }
  ]
}