# EP-14 第 0 轮 reviewer 原始回复（2026-12-16 00:50:29 北京时间）

{
  "verdict": "approved",
  "summary": "EP-14 个人中心已迁移到 Element Plus，DoD 全部满足，四项检查通过，测试覆盖了加载/错误/编辑/通知/改密等状态，未发现 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ProfileView.vue 已全部替换为 Element Plus 组件（el-skeleton/el-result/el-empty/el-card/el-descriptions/el-form/el-input/el-button/el-dialog/el-switch/el-time-picker/el-checkbox/el-alert），按钮使用 el-button 且符合规则，状态文案均为中文（加载失败/暂无个人资料/保存成功/密码已修改等）。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 全部通过；原有用例「改密码表单、强度提示、确认不一致禁用、通知偏好保存」保留未删，并新增了加载/错误/编辑/通知/改密等用例。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/views/ProfileView.vue",
      "issue": "密码强度计算逻辑存在顺序问题：当密码长度 >=8 且同时含字母和数字时返回「强」，否则若长度 >=8 返回「弱」，最后才返回「中」。这意味着长度不足 8 的密码会显示「中」，而长度 >=8 但只含字母或只含数字的密码显示「弱」，语义上「中」反而比「弱」更弱，可能造成用户困惑。",
      "fix": "建议调整强度判断顺序或文案，例如：长度 <8 显示「弱」，长度 >=8 且含字母和数字显示「强」，其余显示「中」。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/ProfileView.spec.ts",
      "issue": "测试中通过 document.body.querySelector 直接操作 Element Plus 弹窗内的 DOM，依赖组件内部实现细节（如 .el-dialog .el-input__inner），未来 Element Plus 升级可能导致测试脆弱。",
      "fix": "可考虑使用 @vue/test-utils 的 findComponent 定位 ElInput/ElButton 组件并通过 props/emits 交互，减少对 DOM 结构的耦合。"
    }
  ]
}