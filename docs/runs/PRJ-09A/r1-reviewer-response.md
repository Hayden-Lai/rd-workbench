# PRJ-09A 第 1 轮 reviewer 原始回复（2026-12-16 05:09:53 北京时间）

{
  "verdict": "needs_changes",
  "summary": "files 测试失败（视频超限用例 TypeError: Cannot read properties of undefined (reading 'bind')），根因是 file-validation.ts 中 hasPrefix 的 Buffer 参数在测试构造的 mock 上未定义，需修复后重新验证。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 PRJ-09A 后端 DoD 无法确认全部满足，因 files 测试失败，且测试文件 projects-attachments.spec.ts 仅覆盖纯函数校验，未覆盖项目附件接口的集成测试。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-attachments.spec.ts 存在且通过（apitest.sh 输出通过）。"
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
      "evidence": "lint/typecheck/build 通过，但 test 失败（files 测试失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/files/file-validation.ts",
      "issue": "files 测试失败：视频超过 100MB 用例 TypeError: Cannot read properties of undefined (reading 'bind')。根因是 hasPrefix 函数中 buffer.length 或 buffer[index] 访问了 undefined，说明测试传入的 buffer 参数为 undefined 或 mock 对象未正确实现 Buffer 接口。",
      "fix": "检查 files.spec.ts 中视频超限用例的构造方式，确保传入 assertSizeAllowed 的 buffer 参数为有效的 Buffer 实例；或在 file-validation.ts 中对 buffer 参数做防御性检查（如 if (!buffer) throw new AppError('FILE_TYPE_NOT_ALLOWED', ...)）。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "uploadAttachment 方法中 @RequirePerm('project.view') 仅要求查看权限，但 service 层 uploadAttachment 要求 can_manage 权限。控制器级权限与 service 级权限不一致，可能导致无管理权限用户上传时返回 403 而非 404（越范围）或 403（无权限），需确认规格要求。",
      "fix": "根据规格确认上传附件所需权限码，若需管理权限，控制器应使用 @RequirePerm('project.manage') 或类似权限码；若规格要求仅查看权限即可上传，则 service 层不应要求 can_manage。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "uploadAttachment 方法中，事务内调用 filesService.storeProjectAttachment 后，若事务回滚，已写入磁盘的文件不会被清理（persistAttachment 的 catch 块只在事务失败时清理，但事务回滚后文件已写入磁盘，且 storeProjectAttachment 内部未处理事务回滚时的文件清理）。",
      "fix": "在 uploadAttachment 事务失败时，清理已写入磁盘的文件；或在 storeProjectAttachment 中传入事务连接时，将文件写入延迟到事务提交后（但需保证数据库记录与文件一致性）。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "removeAttachment 方法中，事务内删除数据库记录后，事务提交前若文件删除失败（removeStoredFile 在事务外调用），会导致数据库记录已删除但文件残留。",
      "fix": "将文件删除操作移到事务提交后，并确保文件删除失败时记录日志或告警；或使用事务内文件删除（但文件系统操作无法回滚）。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "uploadAttachment 方法中，multipart 解析未限制文件大小，可能导致内存溢出（大文件上传）。",
      "fix": "在 multipart 解析时设置文件大小限制（如 100MB），或使用流式处理避免内存溢出。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "downloadAttachment 方法中，StreamableFile 的 disposition 使用 encodeURIComponent 编码文件名，但未处理文件名中的特殊字符（如引号、反斜杠），可能导致响应头注入。",
      "fix": "使用 RFC 5987 编码文件名，并确保文件名经过 sanitizeFilename 处理。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "LIST_PROJECT_ATTACHMENTS_SQL 等 SQL 中，owner_type = 'project' 硬编码，若未来支持其他 owner_type，需修改 SQL。",
      "fix": "可考虑将 owner_type 作为参数传入，但当前规格仅支持 project，可延后。"
    }
  ]
}