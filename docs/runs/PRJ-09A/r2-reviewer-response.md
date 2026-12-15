# PRJ-09A 第 2 轮 reviewer 原始回复（2026-12-16 05:13:23 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck/build 失败（projects.service.ts 两处类型错误），files 测试失败（file-validation.ts 的 hasPrefix 对 undefined buffer 调用 bind 报错），DoD D3/D5 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 PRJ-09A 后端 DoD 未逐条验证；当前实现存在类型错误与 files 测试失败，无法确认全部满足。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-attachments 测试通过，无跳过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "files 测试失败：视频超过 100MB 用例 TypeError: Cannot read properties of undefined (reading 'bind')。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "typecheck 与 build 失败：projects.service.ts(393,9) TS2345、projects.service.ts(419,39) TS2551。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "第 393 行将 number | null 传给需要 number 的参数，typecheck/build 失败。",
      "fix": "对 findAttachmentIdByStoredName 的返回值判空后再传入，或调整该辅助函数返回类型与调用处逻辑。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "第 419 行调用不存在的 repository 方法 findProjectAttachmentByStoredName，typecheck/build 失败。",
      "fix": "在 ProjectsRepository 中新增该方法，或改用已有的 findProjectAttachmentById 并调整查询逻辑。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/files/file-validation.ts",
      "issue": "hasPrefix 在 buffer 为 undefined 时调用 buffer.length 触发 TypeError，导致 files 测试视频超限用例失败。",
      "fix": "在 hasPrefix 开头增加 Buffer.isBuffer(buffer) 判断，与 matchesMagic 中的防御一致。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "uploadAttachment 在事务提交后再次开启事务查询附件 ID，逻辑绕且可能产生竞态；应直接返回事务内插入的 attachment。",
      "fix": "让 storeProjectAttachment 返回完整记录，在事务内直接返回，删除后续按 stored_name 反查的代码。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "上传接口手动遍历 multipart parts，未限制文件数量与字段数量，且缺少对非 file 字段的处理。",
      "fix": "可考虑限制只接受一个 file 字段，并忽略或拒绝其他字段，避免异常输入。"
    }
  ]
}