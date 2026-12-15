# PRJ-09A 第 0 轮 reviewer 原始回复（2026-12-16 05:04:44 北京时间）

{
  "verdict": "needs_changes",
  "summary": "files 测试失败（视频超限用例 TypeError: Cannot read properties of undefined (reading 'bind')），根因是 file-validation.ts 中 hasPrefix 的 prefix 参数类型为 readonly number[]，而调用处传入的是可变 number[] 字面量，在严格类型下导致运行时错误；此外项目附件接口缺少 @RequirePerm 装饰器，违反全局守卫默认拒绝规则。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 PRJ-09A 后端 DoD 未完全满足：files 测试失败，且项目附件接口缺少 @RequirePerm 权限装饰器。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-attachments.spec.ts 中 7 个测试用例全部存在且通过，无 skip/only。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "files.spec.ts 中「视频超过 100MB 抛 FILE_TOO_LARGE」测试失败，TypeError: Cannot read properties of undefined (reading 'bind')。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过，projects 路由与契约一致。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败（files.spec.ts 1 个用例失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/files/file-validation.ts",
      "issue": "hasPrefix 函数参数 prefix 类型为 readonly number[]，但调用处传入的是可变 number[] 字面量（如 [0xff, 0xd8, 0xff]），在严格类型检查下导致运行时错误：TypeError: Cannot read properties of undefined (reading 'bind')。这是 files 测试失败的根因。",
      "fix": "将 hasPrefix 的 prefix 参数类型改为 number[]（或 readonly number[] 但调用处显式断言），确保类型兼容。建议改为：function hasPrefix(buffer: Buffer, prefix: number[]): boolean。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "新增的 4 个项目附件接口（listAttachments、uploadAttachment、downloadAttachment、removeAttachment）均缺少 @RequirePerm 装饰器，违反全局守卫默认拒绝规则（apps/api/AGENTS.md 第 3 节：每个路由必须有 @RequirePerm 或显式 @Public）。",
      "fix": "为每个接口添加 @RequirePerm 装饰器，权限码需与规格一致（如 project.view 用于查看，project.manage 用于上传/删除等），具体权限码以 docs/specs/PRJ-09.md 为准。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "uploadAttachment 方法中，filesService.storeProjectAttachment 在事务内调用，但该方法内部使用 this.db（连接池）而非事务连接 q，可能导致事务不一致。",
      "fix": "将 storeProjectAttachment 改为接收 Queryable 参数，在事务内使用 q 进行数据库操作，确保附件记录与项目状态检查在同一事务中。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "removeAttachment 方法中，删除文件操作（filesService.removeStoredFile）在事务提交后执行，若文件删除失败（非 ENOENT），数据库记录已删除但文件仍存在，导致数据不一致。",
      "fix": "考虑在事务内先删除数据库记录，事务提交后再删除文件；若文件删除失败，记录警告日志并考虑补偿机制（如定时清理孤儿文件）。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "uploadAttachment 方法中，multipart 解析未限制文件大小，可能导致内存溢出（大文件上传）。",
      "fix": "在解析 multipart 时设置文件大小限制（如使用 @fastify/multipart 的 limits 选项），或在上传前检查 Content-Length。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "downloadAttachment 方法中，使用 encodeURIComponent 处理文件名，但未处理 RFC 5987 中的特殊字符（如 ' 和 %），可能导致文件名解析错误。",
      "fix": "使用更完整的 RFC 5987 编码函数，或使用 content-disposition 库处理文件名。"
    }
  ]
}