# PRJ-09 第 1 轮 product 提示词（2026-12-16 04:56:06 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个开发小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（现有接口、要调用的函数签名、要仿照的模板页面写法如路由条目/表格/页头/「更多」下拉/右侧属性面板/确认弹窗，从下方参考资料中**原样复制**，标明出处文件）；4 接口与数据定义（路径、方法、请求/响应 JSON 示例、每种错误的错误码+HTTP 状态+中文文案、前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS/本项目 PM）；7 必须新增的测试用例清单（describe/it 名称 + 前置数据 + 断言）；8 明确不准动的地方；9 DoD。
「现有代码原文摘录」必须是参考资料中真实存在的原文，不得改写或编造。前端规格涉及的后端接口以参考资料里的后端规格/控制器原文为准。
不要发明参考资料里没有的函数或文件；需要新函数就在规格里写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# PRJ-09 项目附件（R-PRJ-08）：后端接口 + 前端附件页签
需求 R-PRJ-08：项目附件——成员可查看/下载；PM/经理/BOSS 可上传/删除；类型/大小限制、鉴权、审计。plan.md：复用 attachment 表 owner_type='project'。

本规格同时覆盖后端和前端，但实现时拆成两个小任务：PRJ-09A 后端、PRJ-09B 前端。规格里要分别列出两个子任务各自的文件清单、测试清单和 DoD。

【总管定的口径】
1. 后端接口（都挂在 /api/projects 下，控制器级 @RequirePerm('project.view')，与现有项目接口一致）：
   - GET /projects/:id/attachments → 200 { items: [{ id, original_name, mime, size, uploaded_by, uploaded_by_name, created_at }], can_upload }。按 created_at 倒序。can_upload 表示当前用户现在能否上传（有上传权限且项目未结束）。
   - POST /projects/:id/attachments → multipart/form-data，字段名 file；201 返回新建附件记录（同上单项字段）。写请求必须带 X-Requested-With: rdw（照 files.controller.ts 的 assertWriteRequest）。
   - GET /projects/:id/attachments/:attachmentId/download → 文件流，Content-Disposition attachment，文件名按 UTF-8 编码（照 files.controller.ts 下载写法）。
   - DELETE /projects/:id/attachments/:attachmentId → 200 { id, deleted: true }。删除数据库行并删除落盘文件（落盘文件删不掉只记日志，不影响结果）；写审计。
2. 权限：
   - 查看/下载：能看到该项目的人都可以（沿用 resolveProjectAccess 的 visible，含成员、观察者、数据范围内的组长/经理、BOSS）。看不到项目 → 404「项目不存在或无权查看」（与现有项目详情一致）。销售无 project.view → 403。
   - 上传/删除：本项目 PM，或有 project.edit 权限的人（经理/BOSS）；即 resolveProjectAccess 的 can_manage。能看但不能管理 → 403。
   - 项目 completed / cancelled 时禁止上传和删除 → 422 RULE_TASK_STATE_INVALID「项目已结束，不能修改」（与现有项目修改一致）；paused 允许。
   - 附件不存在、owner_type 不是 'project'、或 owner_id 不等于路径中的项目 id → 404「附件不存在」。
3. 类型和大小限制：直接复用 files.service.ts 现有规则，不得另定数值：白名单 ALLOWED_MIMES（14 种）、普通文件 20MB（NORMAL_FILE_MAX）、视频 100MB（VIDEO_FILE_MAX）、魔数校验 matchesMagic（text/plain 跳过，允许空文件）、文件名清洗 sanitizeFilename、落盘路径 年/月/uuid.ext。这些目前是 files.service.ts 的模块私有常量/函数。规格要给出复用方式：优先把这些校验抽成 apps/api/src/modules/files/ 下的共享纯函数文件供两处调用，且 files.service.ts 的对外行为不得改变；如果不抽，就在项目附件服务里逐字复制同样的规则并在规格中说明原因。multipart 由 files 模块注册，规格要确认项目模块能拿到 multipart 请求（request.parts()），并写明如果不能要怎么处理。
4. 审计：上传写 action 'project.attachment.upload'，删除写 'project.attachment.delete'，targetType 'attachment'，与业务写入同一事务；审计失败则回滚。下载是否审计：现有任务附件下载不审计，项目附件下载也不审计。
5. 数据库：不新增迁移，attachment 表已有 owner_type/owner_id。
6. 前端：在项目详情页 ProjectDetailView.vue 的 el-tabs 末尾追加「附件」页签（tab 值 attachments），支持 ?tab=attachments 直达。新建 ProjectAttachments.vue：
   - 列表用 el-table：文件名、大小（人类可读）、上传人、上传时间、操作（下载；有权限时删除）。
   - can_upload 为 true 时显示一个主按钮「上传附件」（el-upload 或隐藏 file input），上传中禁用。
   - 删除用 confirmDanger 二次确认。
   - 错误用后端 message 提示（ElMessage.error）。
   - 空列表显示「暂无附件」。
   - 风格照模板页面；不动甘特图组件里重复的标题和属性面板。
   - 下载：前端 API 层提供下载函数。注意现有任务附件下载用 window.open 打开 /api/files/:id/download；项目附件下载也可用同样方式，但要经 api 层封装。
7. 5 角色：销售何晓琳、工程师郑雅琴、组长林建华、经理许国栋、BOSS 张三，加上本项目 PM；权限矩阵要覆盖这些角色，以及成员/观察者/非成员的区别。

规格必须包含：要改的文件和改法；现有函数签名、表结构、接口原文（files/evidence 模块、attachment 表、project-access、projects 控制器/服务、审计服务、前端 client 的 postForm、confirm.ts、ProjectDetailView 的页签写法、FileUploader.vue）；输入输出例子；边界情况；权限矩阵；必须的测试；不许动的部分。

# 总管审核意见（必须逐条修正）
# PRJ-09 规格审核意见（总管）

1. 前端文件清单漏了测试文件：必须列入新建 `apps/web/src/views/projects/ProjectAttachments.spec.ts`（和现有项目组件测试放在同一目录，**不要**放 `__tests__/` 子目录）以及按需修改 `apps/web/src/views/projects/ProjectDetailView.spec.ts`（只追加页签用例，已有用例不改）。§7 的路径同步改。
2. 后端如果项目有 OpenAPI 契约文件 `docs/api/paths/projects.yaml` 并被契约检查，列入文件清单并说明追加 4 个路径；禁止 $ref 指向 '#/paths/...'。请核对参考资料后写明。另外 `projects.dto.ts` 需要新增附件 id 参数 schema 时可以追加，但不得改已有 schema，文件清单要写上。
3. 删除按钮的显示条件：列表接口只返回 `can_upload`。已结束项目的 PM 如果按 can_manage 显示删除，点了会得到 422。改为：删除按钮与上传按钮一样，只在 `can_upload=true` 时显示。组件不需要额外的 canManage prop；§7 前端用例同步改。
4. §2 后端写「≤5 个文件」但列了 6 个，删掉数量限制的说法。`file-validation.ts` 抽取方案可以，但要写清楚：`files.service.ts` 中被移走的函数改为 import，逻辑逐字不变；现有 `apps/api/test/files.spec.ts` 必须全部通过。
5. multipart：写明项目模块如何确保 `@fastify/multipart` 已注册（files 模块在 onModuleInit 注册，是全局实例级注册），以及如果 parts() 不可用的处理。
6. 错误文案：404 项目不可见的文案以现有 projects.service.ts 实际文案为准，请核对原文后统一。
7. 权限矩阵补充：经理/BOSS 对 completed 项目上传/删除 422；paused 项目允许。


# 上一版规格
# PRJ-09 项目附件（R-PRJ-08）详细规格

## 1 目标与范围

实现项目附件的完整能力：项目成员可查看/下载附件；本项目 PM、经理、BOSS 可上传/删除附件。复用现有 `attachment` 表（`owner_type='project'`），不新增数据库迁移。

本规格同时覆盖后端和前端，但实现拆成两个小任务：

- **PRJ-09A 后端**：新增 4 个接口（列表、上传、下载、删除），复用 files 模块的校验规则，写审计。
- **PRJ-09B 前端**：项目详情页新增「附件」页签，列表展示、上传、下载、删除。

**范围外（不做）**：
- 不新增数据库迁移。
- 不修改现有 `/api/files/*` 接口的行为。
- 不修改甘特图组件里重复的标题和属性面板。
- 下载不写审计（与现有任务附件下载一致）。

---

## 2 要改/新建的文件清单

### PRJ-09A 后端（≤5 个文件）

| 文件 | 操作 | 改法 |
|---|---|---|
| `apps/api/src/modules/files/file-validation.ts` | **新建** | 从 `files.service.ts` 抽出共享校验纯函数：`ALLOWED_MIMES`、`NORMAL_FILE_MAX`、`VIDEO_FILE_MAX`、`assertAllowedMime`、`assertSizeAllowed`、`assertMagic`、`sanitizeFilename`、`extensionFrom`、`buildStoredRelativeName`、`resolveStoredPath`、`assertFileReadable`。`files.service.ts` 改为从这里导入，对外行为不变。 |
| `apps/api/src/modules/files/files.service.ts` | **修改** | 删除被抽走的私有常量/函数，改为从 `file-validation.ts` 导入。`upload`/`download` 方法签名与行为不变。 |
| `apps/api/src/modules/projects/projects.controller.ts` | **修改** | 新增 4 个路由：`GET :id/attachments`、`POST :id/attachments`、`GET :id/attachments/:attachmentId/download`、`DELETE :id/attachments/:attachmentId`。 |
| `apps/api/src/modules/projects/projects.service.ts` | **修改** | 新增 4 个方法：`listAttachments`、`uploadAttachment`、`downloadAttachment`、`deleteAttachment`。 |
| `apps/api/src/modules/projects/projects.repository.ts` | **修改** | 新增附件相关 SQL 常量与方法：`listProjectAttachments`、`findProjectAttachment`、`insertProjectAttachment`、`deleteProjectAttachment`。 |
| `apps/api/src/modules/projects/projects.module.ts` | **修改** | 导入 `FilesModule`（或 `file-validation.ts` 所需依赖），注入 `UPLOAD_DIR`。 |

> 说明：`file-validation.ts` 中的 `resolveStoredPath` 和 `assertFileReadable` 需要 `UPLOAD_DIR` 和 `Logger`。为保持纯函数简单，`resolveStoredPath(uploadDir, storedName)` 改为接收 `uploadDir` 参数；`assertFileReadable` 保留在 files.service.ts 中（它依赖 Logger 实例），项目附件服务里复制同样的逻辑（约 10 行）或抽成接收 logger 的函数。**推荐**：`file-validation.ts` 导出纯函数（不含 Logger），`assertFileReadable` 逻辑在两个 service 中各写一份（都是 `fs.stat` + ENOENT 判断，约 8 行），避免过度抽象。

### PRJ-09B 前端（≤4 个文件）

| 文件 | 操作 | 改法 |
|---|---|---|
| `apps/web/src/api/projects.ts` | **修改** | 新增附件相关类型与函数：`ProjectAttachment`、`listProjectAttachments`、`uploadProjectAttachment`、`deleteProjectAttachment`、`downloadProjectAttachment`。 |
| `apps/web/src/views/projects/ProjectAttachments.vue` | **新建** | 附件列表组件：el-table 展示，上传按钮（can_upload 时显示），删除按钮（can_manage 时显示），空状态「暂无附件」。 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | **修改** | `activeTab` 类型加 `'attachments'`；`initTabFromQuery` 和 `handleTabChange` 加 `attachments` 分支；el-tabs 末尾追加 `<el-tab-pane label="附件" name="attachments">`。 |

---

## 3 现有代码原文摘录

### 3.1 files.controller.ts 的 assertWriteRequest（出处：`apps/api/src/modules/files/files.controller.ts`）

```typescript
  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
  }
```

### 3.2 files.controller.ts 的下载写法（出处：`apps/api/src/modules/files/files.controller.ts`）

```typescript
  @Get(':id/download')
  @RequirePerm()
  async download(
    @Param('id', new ZodValidationPipe(FileIdParamSchema)) id: number,
    @Req() request: FastifyRequest,
  ): Promise<StreamableFile> {
    const user = (request as AuthenticatedRequest).user;
    const result = await this.filesService.download(id, { id: user.id });

    const stream = createReadStream(result.absolutePath);
    return new StreamableFile(stream, {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }
```

### 3.3 files.controller.ts 的 multipart 解析（出处：`apps/api/src/modules/files/files.controller.ts`）

```typescript
    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';
    const fields: Record<string, string> = {};

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      } else {
        if (typeof part.value === 'string') {
          fields[part.fieldname] = part.value;
        }
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }
```

### 3.4 files.service.ts 的校验常量与函数（出处：`apps/api/src/modules/files/files.service.ts`）

```typescript
const NORMAL_FILE_MAX = 20 * 1024 * 1024;
const VIDEO_FILE_MAX = 100 * 1024 * 1024;

const ALLOWED_MIMES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'application/zip',
]);
```

```typescript
function hasPrefix(buffer: Buffer, prefix: number[]): boolean {
  if (buffer.length < prefix.length) {
    return false;
  }
  return prefix.every((byte, index) => buffer[index] === byte);
}

function matchesMagic(mime: string, buffer: Buffer): boolean {
  if (mime === 'text/plain') {
    // 规格要求 text/plain 无固定魔数，跳过魔数校验，空 buffer 也允许。
    return true;
  }
  if (buffer.length === 0) {
    return false;
  }

  switch (mime) {
    case 'image/jpeg':
      return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return hasPrefix(buffer, [0x47, 0x49, 0x46, 0x38]);
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return hasPrefix(buffer, [0x25, 0x50, 0x44, 0x46]);
    case 'application/msword':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-excel':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-powerpoint':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'video/mp4':
      return (
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]) ||
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70])
      );
    case 'application/zip':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    default:
      return false;
  }
}
```

```typescript
  private assertAllowedMime(mime: string): void {
    if (!ALLOWED_MIMES.has(mime)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
    }
  }

  private assertSizeAllowed(mime: string, size: number): void {
    const limit = mime.startsWith('video/') ? VIDEO_FILE_MAX : NORMAL_FILE_MAX;
    if (size > limit) {
      throw new AppError('FILE_TOO_LARGE', '文件大小超出限制');
    }
  }

  private assertMagic(mime: string, buffer: Buffer): void {
    if (!matchesMagic(mime, buffer)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
    }
  }

  private sanitizeFilename(filename: string): string {
    const normalized = filename.replace(/\\/g, '/');
    const base = normalized.split('/').pop() ?? '';
    const sanitized = base.replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]/g, '_');
    return sanitized.slice(0, 255) || 'file';
  }

  private extensionFrom(sanitizedFilename: string): string {
    const ext = posix.extname(sanitizedFilename).toLowerCase();
    return ext.startsWith('.') ? ext : '';
  }

  private buildStoredRelativeName(now: Date, ext: string): string {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    return `${year}/${month}/${id}${ext}`;
  }

  private resolveStoredPath(storedName: string): string {
    if (!storedName || storedName.includes('\0')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    if (storedName.includes('\\')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const segments = storedName.split('/');
    if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const normalized = posix.normalize(storedName);
    if (normalized !== storedName) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const absolute = resolve(this.uploadDir, normalized);
    const relativePath = relative(this.uploadDir, absolute);
    if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    return absolute;
  }
```

### 3.5 files.service.ts 的落盘与事务写法（出处：`apps/api/src/modules/files/files.service.ts`）

```typescript
    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    try {
      return await this.db.tx(async (q) => {
        const attachment = await this.filesRepository.insertAttachment(q, {
          ownerType,
          ownerId,
          storedName,
          originalName,
          mime: file.mime,
          size: file.buffer.length,
          sha256,
          uploadedBy: actor.id,
        });

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'file.upload',
            targetType: 'attachment',
            targetId: String(attachment.id),
            before: null,
            after: {
              owner_type: ownerType,
              owner_id: ownerId,
              original_name: originalName,
              size: file.buffer.length,
              mime: file.mime,
            },
            result: 'success',
            requestId: requestId ?? null,
          },
          q,
        );

        return attachment;
      });
    } catch (error) {
      await fs.unlink(absolutePath).catch((unlinkError: unknown) => {
        this.logger.warn(
          `附件落盘后数据库写入失败，清理文件失败：${String(unlinkError)}`,
        );
      });
      throw error;
    }
```

### 3.6 files.repository.ts 的 insertAttachment（出处：`apps/api/src/modules/files/files.repository.ts`）

```typescript
const INSERT_ATTACHMENT_SQL = `
  INSERT INTO attachment
    (owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8)
  RETURNING
    id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
`;

const FIND_ATTACHMENT_BY_ID_SQL = `
  SELECT id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
    FROM attachment
   WHERE id = $1
`;
```

```typescript
  async insertAttachment(
    q: Queryable,
    data: InsertAttachmentData,
  ): Promise<AttachmentRecord> {
    const result = await q.query<AttachmentRow>(INSERT_ATTACHMENT_SQL, [
      data.ownerType,
      data.ownerId,
      data.storedName,
      data.originalName,
      data.mime,
      data.size,
      data.sha256,
      data.uploadedBy,
    ]);

    const row = result.rows[0];
    if (!row) {
      throw new Error('附件写入失败');
    }
    return row;
  }

  async findAttachmentById(
    q: Queryable,
    id: number,
  ): Promise<AttachmentRecord | null> {
    const result = await q.query<AttachmentRow>(FIND_ATTACHMENT_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }
```

### 3.7 attachment 表结构（出处：`apps/api/migrations/0005_plan_task.sql` + `0010` + `0011`）

```sql
create table attachment (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id bigint not null,
  stored_name uuid not null,          -- 0010 改为 text
  original_name text not null,
  mime text not null,
  size bigint not null check (size > 0),  -- 0011 改为 size >= 0
  sha256 text not null,
  uploaded_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);
```

### 3.8 project-access.ts 的 resolveProjectAccess（出处：`apps/api/src/modules/projects/project-access.ts`）

```typescript
export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } =
    input;

  if (deleted) {
    return { visible: false, can_manage: false, show_points: false };
  }

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return { visible: false, can_manage: false, show_points: false };
}
```

### 3.9 projects.service.ts 的 getAccess（出处：`apps/api/src/modules/projects/projects.service.ts`）

```typescript
  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }
```

### 3.10 projects.service.ts 的项目状态校验（出处：`apps/api/src/modules/projects/projects.service.ts`）

```typescript
      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }
```

### 3.11 audit.service.ts 的 write 签名（出处：`apps/api/src/modules/audit/audit.service.ts`）

```typescript
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}
```

```typescript
  async write(entry: AuditEntry, q?: Queryable): Promise<void> {
    const queryable = q ?? this.db;
    const before = this.stringifyJsonb(this.redact(entry.before));
    const after = this.stringifyJsonb(this.redact(entry.after));

    await queryable.query(INSERT_AUDIT_SQL, [
      entry.actorId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      before,
      after,
      entry.reason ?? null,
      entry.result ?? null,
      entry.requestId ?? null,
    ]);
  }
```

### 3.12 projects.controller.ts 的控制器级权限装饰器（出处：`apps/api/src/modules/projects/projects.controller.ts`）

```typescript
@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
```

### 3.13 projects.controller.ts 的 Param 校验（出处：`apps/api/src/modules/projects/projects.controller.ts`）

```typescript
  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }
```

### 3.14 projects.dto.ts 的 ProjectIdParamSchema（出处：`apps/api/src/modules/projects/projects.dto.ts`）

```typescript
export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;
```

### 3.15 files.dto.ts 的 FileIdParamSchema（出处：`apps/api/src/modules/files/files.dto.ts`）

```typescript
export const FileIdParamSchema = z.coerce
  .number()
  .int()
  .positive('附件 ID 必须是正整数');
export type FileIdParam = z.infer<typeof FileIdParamSchema>;
```

### 3.16 files.module.ts 的 multipart 注册（出处：`apps/api/src/modules/files/files.module.ts`）

```typescript
@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [FilesController],
  providers: [
    FilesRepository,
    FilesService,
    { provide: Clock, useValue: clock },
    {
      provide: 'UPLOAD_DIR',
      useFactory: () => loadConfig(process.env).UPLOAD_DIR,
    },
  ],
  exports: [FilesService],
})
export class FilesModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const instance = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    if (!instance.hasPlugin('@fastify/multipart')) {
      await instance.register(multipart, {
        limits: { fileSize: 200 * 1024 * 1024 },
      });
    }
  }
}
```

**multipart 可用性确认**：`FilesModule` 在 `onModuleInit` 中向 Fastify 实例注册 `@fastify/multipart` 插件。只要 `FilesModule` 被导入到应用模块图中（当前已在 `AppModule` 中），插件就会注册到全局 Fastify 实例，因此 `ProjectsController` 中的 `request.parts()` 可用。**ProjectsModule 不需要额外注册 multipart**，只需确保 `FilesModule` 已被应用加载（现状已满足）。

### 3.17 projects.module.ts 现状（出处：`apps/api/src/modules/projects/projects.module.ts`）

```typescript
@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}
```

### 3.18 前端 client.ts 的 postForm（出处：`apps/web/src/api/client.ts`）

```typescript
/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export async function postForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'rdw' },
    body: formData,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw await parseErrorBody(response);
  }
  if (!response.ok) {
    throw await parseErrorBody(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const data: unknown = await response.json();
  return data as T;
}
```

### 3.19 前端 confirm.ts 的 confirmDanger（出处：`apps/web/src/utils/confirm.ts`）

```typescript
export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}
```

### 3.20 前端 ProjectDetailView.vue 的页签写法（出处：`apps/web/src/views/projects/ProjectDetailView.vue`）

```typescript
const activeTab = ref<'overview' | 'tasks' | 'members' | 'gantt'>('overview');
```

```typescript
function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (tab === 'tasks' || tab === 'members' || tab === 'gantt') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}
```

```html
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              ...
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              ...
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              ...
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>
          </el-tabs>
```

### 3.21 前端 ProjectDetailView.vue 的表格写法（出处：`apps/web/src/views/projects/ProjectDetailView.vue`）

```html
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
```

### 3.22 前端 ProjectDetailView.vue 的时间格式化（出处：`apps/web/src/views/projects/ProjectDetailView.vue`）

```typescript
function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
```

### 3.23 前端 FileUploader.vue 的 formatSize（出处：`apps/web/src/components/tasks/FileUploader.vue`）

```typescript
function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}
```

### 3.24 前端 acceptanceApi.ts 的下载方式（出处：`apps/web/src/components/acceptance/acceptanceApi.ts`）

```typescript
export function downloadAttachment(attachmentId: string): void {
  window.open(`/api/files/${encodeURIComponent(attachmentId)}/download`, '_blank');
}
```

---

## 4 接口与数据定义

### 4.1 GET /api/projects/:id/attachments

**权限**：控制器级 `@RequirePerm('project.view')`；service 内用 `getAccess` 判断 `visible`。

**响应 200**：

```json
{
  "items": [
    {
      "id": 1,
      "original_name": "设计文档.pdf",
      "mime": "application/pdf",
      "size": 2048576,
      "uploaded_by": 12,
      "uploaded_by_name": "郑雅琴",
      "created_at": "2026-12-15T08:30:00.000Z"
    }
  ],
  "can_upload": true
}
```

- `items` 按 `created_at DESC, id DESC` 排序。
- `can_upload` = `access.can_manage && 项目状态不是 completed/cancelled`。

**错误**：

| 场景 | HTTP | code | message |
|---|---|---|---|
| 未登录 | 401 | AUTH_UNAUTHENTICATED | 未登录或登录已过期 |
| 销售（无 project.view） | 403 | PERM_FORBIDDEN | 没有操作权限 |
| 项目不存在或不可见 | 404 | NOT_FOUND | 项目不存在 |

### 4.2 POST /api/projects/:id/attachments

**权限**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 判断 `can_manage`。

**请求**：`multipart/form-data`，字段名 `file`。必须带 `X-Requested-With: rdw`。

**响应 201**：

```json
{
  "id": 2,
  "original_name": "测试报告.xlsx",
  "mime": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "size": 15360,
  "uploaded_by": 12,
  "uploaded_by_name": "郑雅琴",
  "created_at": "2026-12-15T09:00:00.000Z"
}
```

**错误**：

| 场景 | HTTP | code | message |
|---|---|---|---|
| 未登录 | 401 | AUTH_UNAUTHENTICATED | 未登录或登录已过期 |
| 销售（无 project.view） | 403 | PERM_FORBIDDEN | 没有操作权限 |
| 项目不存在或不可见 | 404 | NOT_FOUND | 项目不存在 |
| 可见但无管理权限 | 403 | PERM_FORBIDDEN | 没有执行该操作的权限 |
| 项目 completed/cancelled | 422 | RULE_TASK_STATE_INVALID | 项目已结束，不能修改 |
| 缺少 X-Requested-With | 422 | VALIDATION_FAILED | 缺少 X-Requested-With 请求头 |
| 缺少文件 | 400 | VALIDATION_FAILED | 缺少文件 |
| 类型不在白名单 | 415 | FILE_TYPE_NOT_ALLOWED | 文件类型不允许 |
| 魔数不匹配 | 415 | FILE_TYPE_NOT_ALLOWED | 文件内容与类型不匹配 |
| 普通文件 >20MB / 视频 >100MB | 413 | FILE_TOO_LARGE | 文件大小超出限制 |

### 4.3 GET /api/projects/:id/attachments/:attachmentId/download

**权限**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 判断 `visible`。

**响应 200**：文件流，`Content-Type` 为附件 mime，`Content-Disposition: attachment; filename*=UTF-8''<encodeURIComponent(original_name)>`。

**错误**：

| 场景 | HTTP | code | message |
|---|---|---|---|
| 未登录 | 401 | AUTH_UNAUTHENTICATED | 未登录或登录已过期 |
| 销售（无 project.view） | 403 | PERM_FORBIDDEN | 没有操作权限 |
| 项目不存在或不可见 | 404 | NOT_FOUND | 项目不存在 |
| 附件不存在 / owner_type≠project / owner_id≠项目id | 404 | NOT_FOUND | 附件不存在 |
| 落盘文件不存在 | 404 | NOT_FOUND | 附件文件不存在 |
| stored_name 路径非法 | 415 | FILE_TYPE_NOT_ALLOWED | 附件路径非法 |

### 4.4 DELETE /api/projects/:id/attachments/:attachmentId

**权限**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 判断 `can_manage`。

**响应 200**：

```json
{
  "id": 3,
  "deleted": true
}
```

**错误**：

| 场景 | HTTP | code | message |
|---|---|---|---|
| 未登录 | 401 | AUTH_UNAUTHENTICATED | 未登录或登录已过期 |
| 销售（无 project.view） | 403 | PERM_FORBIDDEN | 没有操作权限 |
| 项目不存在或不可见 | 404 | NOT_FOUND | 项目不存在 |
| 可见但无管理权限 | 403 | PERM_FORBIDDEN | 没有执行该操作的权限 |
| 项目 completed/cancelled | 422 | RULE_TASK_STATE_INVALID | 项目已结束，不能修改 |
| 附件不存在 / owner_type≠project / owner_id≠项目id | 404 | NOT_FOUND | 附件不存在 |

> 删除时落盘文件删不掉只记日志（`logger.warn`），不影响返回 200。

### 4.5 前端 API 函数签名（`apps/web/src/api/projects.ts` 新增）

```typescript
export interface ProjectAttachment {
  id: number;
  original_name: string;
  mime: string;
  size: number;
  uploaded_by: number;
  uploaded_by_name: string;
  created_at: string;
}

export interface ProjectAttachmentListResponse {
  items: ProjectAttachment[];
  can_upload: boolean;
}

export async function listProjectAttachments(
  projectId: string | number,
): Promise<ProjectAttachmentListResponse>;

export async function uploadProjectAttachment(
  projectId: string | number,
  file: File,
): Promise<ProjectAttachment>;

export async function deleteProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): Promise<{ id: number; deleted: boolean }>;

export function downloadProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): void;
```

`downloadProjectAttachment` 实现：

```typescript
export function downloadProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): void {
  window.open(
    `/api/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}/download`,
    '_blank',
  );
}
```

---

## 5 页面结构与交互

### 5.1 ProjectAttachments.vue 组件结构

```
┌─────────────────────────────────────────────────┐
│ plane-card                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ [上传附件]（can_upload=true 时显示，主按钮） │ │
│ └─────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────┐ │
│ │ el-table                                     │ │
│ │ 文件名 | 大小 | 上传人 | 上传时间 | 操作     │ │
│ │ 下载（链接按钮）  删除（can_manage 时显示）  │ │
│ └─────────────────────────────────────────────┘ │
│ 空状态：el-empty「暂无附件」                     │
└─────────────────────────────────────────────────┘
```

### 5.2 交互流程

**加载列表**：
- 用户切到「附件」页签 → 组件 `onMounted` 调 `listProjectAttachments(projectId)` → 加载中显示 `v-loading` → 成功渲染表格 → 失败 `ElMessage.error(后端 message)`。

**上传**：
- 用户点击「上传附件」→ 隐藏 `<input type="file">` 触发文件选择 → 选中文件后立即调 `uploadProjectAttachment` → 上传中按钮 `loading` + `disabled` → 成功 `ElMessage.success('附件已上传')` + 刷新列表 → 失败 `ElMessage.error(后端 message)`。

**下载**：
- 用户点击「下载」→ `downloadProjectAttachment(projectId, attachment.id)` → 浏览器打开新窗口下载。

**删除**：
- 用户点击「删除」→ `confirmDanger('确认删除附件「xxx」？删除后不可恢复。', { title: '删除附件', confirmText: '删除' })` → 确认后调 `deleteProjectAttachment` → 成功 `ElMessage.success('附件已删除')` + 刷新列表 → 失败 `ElMessage.error(后端 message)`。

### 5.3 输入输出示例

| 用户操作 | 界面结果 |
|---|---|
| 成员打开项目详情，点「附件」页签 | 表格显示附件列表（文件名、大小、上传人、上传时间），无附件时显示「暂无附件」 |
| PM 打开附件页签 | 表格上方显示「上传附件」主按钮，每行操作列显示「下载」和「删除」 |
| 普通成员打开附件页签 | 无「上传附件」按钮，操作列只有「下载」 |
| PM 点「上传附件」选一个 PDF | 按钮转圈禁用，成功后列表顶部出现新附件，提示「附件已上传」 |
| PM 上传一个 .exe | 提示「文件类型不允许」 |
| PM 上传 25MB 的 txt | 提示「文件大小超出限制」 |
| PM 点「删除」再点「取消」 | 弹窗关闭，无变化 |
| PM 点「删除」再点「删除」 | 附件从列表消失，提示「附件已删除」 |
| 已完成项目的 PM 打开附件页签 | 无「上传附件」按钮，操作列只有「下载」（can_upload=false） |
| 已完成项目的 PM 尝试删除（如通过旧页面） | 后端返回 422「项目已结束，不能修改」 |

---

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | 查看列表 | 下载 | 上传 | 删除 | 说明 |
|---|---|---|---|---|---|
| 销售何晓琳 | 403（无 project.view） | 403 | 403 | 403 | 控制器级 @RequirePerm('project.view') 拦截 |
| 工程师郑雅琴（项目成员） | ✅ | ✅ | ❌ 403 | ❌ 403 | visible=true, can_manage=false |
| 工程师郑雅琴（观察者） | ✅ | ✅ | ❌ 403 | ❌ 403 | 同上 |
| 工程师郑雅琴（非成员、非数据范围） | 404 | 404 | 404 | 404 | visible=false |
| 组长林建华（数据范围内、非成员） | ✅ | ✅ | ❌ 403 | ❌ 403 | visible=true（inScope）, can_manage=false |
| 组长林建华（数据范围外、非成员） | 404 | 404 | 404 | 404 | visible=false |
| 经理许国栋（有 project.edit） | ✅ | ✅ | ✅ | ✅ | can_manage=true |
| BOSS 张三（有 project.edit） | ✅ | ✅ | ✅ | ✅ | can_manage=true |
| 本项目 PM（工程师当 PM） | ✅ | ✅ | ✅ | ✅ | pmId===userId → can_manage=true |

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 项目 completed / cancelled 时上传 | 422 RULE_TASK_STATE_INVALID「项目已结束，不能修改」 |
| 项目 completed / cancelled 时删除 | 422 RULE_TASK_STATE_INVALID「项目已结束，不能修改」 |
| 项目 paused 时上传/删除 | 允许（与现有项目修改一致） |
| 附件 owner_type ≠ 'project' | 404「附件不存在」 |
| 附件 owner_id ≠ 路径项目 id | 404「附件不存在」 |
| 附件 id 不是正整数 | 400 VALIDATION_FAILED（ZodValidationPipe） |
| 上传空文件（text/plain） | 允许（matchesMagic 跳过，size=0 通过） |
| 上传空文件（非 text/plain） | 415 FILE_TYPE_NOT_ALLOWED「文件内容与类型不匹配」 |
| 落盘文件被手动删除后下载 | 404「附件文件不存在」 |
| 删除时落盘文件已不存在 | 记 warn 日志，数据库行删除，返回 200 |
| 上传时数据库写入失败 | 回滚事务，清理落盘文件，抛错 |
| 审计写入失败 | 事务回滚（含数据库行和落盘文件清理） |
| 列表为空 | 返回 `{ items: [], can_upload: <bool> }` |
| 并发删除同一附件 | 第二个请求 404「附件不存在」 |

---

## 7 必须新增的测试用例清单

### PRJ-09A 后端测试（`apps/api/test/projects-attachments.spec.ts` 新建）

参考 `apps/api/test/projects-members.spec.ts` 的 fixture 结构（`createTestApp`、`createTestDatabase`、`cookie`、`call`、`seedRole`、`grant`、`insertUser`）。

**fixture 前置数据**：
- 角色：boss(all)、manager(team, 含 project.view/create/edit/delete)、group_leader(group, 含 project.view)、engineer(self, 含 project.view)、sales_ops(related, 无 project.view)。
- 用户：BOSS、MANAGER、GROUP_LEADER、EA（P1 的 PM）、EB（P1 成员）、EC（P1 观察者）、ED（非成员）、SALES。
- 项目：P1（active，PM=EA，成员 EB，观察者 EC）、P2（completed，PM=EA）。
- 附件：P1 下插入 2 条 attachment（owner_type='project'），P2 下插入 1 条。

**describe('project attachments list')**：

| it 名称 | 断言 |
|---|---|
| `成员查看附件列表返回 200 且按 created_at 倒序` | statusCode=200；items.length=2；items[0].id > items[1].id；can_upload=false（EB 是成员非 PM） |
| `PM 查看附件列表 can_upload=true` | EA 调用；statusCode=200；can_upload=true |
| `观察者查看附件列表返回 200` | EC 调用；statusCode=200 |
| `非成员查看附件列表返回 404` | ED 调用；statusCode=404；code=NOT_FOUND |
| `销售查看附件列表返回 403` | SALES 调用；statusCode=403；code=PERM_FORBIDDEN |
| `completed 项目 PM 查看 can_upload=false` | EA 调 P2；statusCode=200；can_upload=false |

**describe('project attachment upload')**：

| it 名称 | 断言 |
|---|---|
| `PM 上传 PNG 返回 201 且落盘` | EA 上传合法 PNG；statusCode=201；body.original_name 正确；文件存在于 UPLOAD_DIR |
| `成员上传返回 403` | EB 上传；statusCode=403；code=PERM_FORBIDDEN |
| `非成员上传返回 404` | ED 上传；statusCode=404 |
| `销售上传返回 403` | SALES 上传；statusCode=403 |
| `completed 项目上传返回 422` | EA 对 P2 上传；statusCode=422；code=RULE_TASK_STATE_INVALID |
| `上传缺少 X-Requested-With 返回 422` | EA 上传不带 header；statusCode=422；code=VALIDATION_FAILED |
| `上传类型不在白名单返回 415` | EA 上传 .exe；statusCode=415；code=FILE_TYPE_NOT_ALLOWED |
| `上传伪造扩展名返回 415` | EA 上传 jpg 但内容是文本；statusCode=415 |
| `上传超过 20MB 返回 413` | EA 上传 21MB txt；statusCode=413；code=FILE_TOO_LARGE |
| `上传 text/plain 空文件返回 201` | EA 上传空 txt；statusCode=201 |
| `上传写审计 project.attachment.upload` | 上传成功后查 audit_log 表有 action='project.attachment.upload' 且 target_type='attachment' |

**describe('project attachment download')**：

| it 名称 | 断言 |
|---|---|
| `成员下载返回 200 且内容正确` | EB 下载；statusCode=200；body 等于文件内容；content-disposition 含 filename* |
| `非成员下载返回 404` | ED 下载；statusCode=404 |
| `销售下载返回 403` | SALES 下载；statusCode=403 |
| `附件 owner_type 不是 project 返回 404` | 插入 owner_type='task' 的附件，用项目下载接口；statusCode=404 |
| `附件 owner_id 不匹配返回 404` | 用 P2 的附件 id 调 P1 的下载接口；statusCode=404 |
| `附件 id 不存在返回 404` | 调不存在的 id；statusCode=404 |

**describe('project attachment delete')**：

| it 名称 | 断言 |
|---|---|
| `PM 删除返回 200 且数据库行删除` | EA 删除；statusCode=200；body.deleted=true；查库行不存在 |
| `成员删除返回 403` | EB 删除；statusCode=403 |
| `非成员删除返回 404` | ED 删除；statusCode=404 |
| `completed 项目删除返回 422` | EA 对 P2 删除；statusCode=422；code=RULE_TASK_STATE_INVALID |
| `删除写审计 project.attachment.delete` | 删除成功后查 audit_log 有 action='project.attachment.delete' |
| `删除不存在的附件返回 404` | 删除不存在的 id；statusCode=404 |

### PRJ-09B 前端测试（`apps/web/src/views/projects/__tests__/ProjectAttachments.spec.ts` 新建）

参考 T-10 约定：`mount` 时 `global.plugins` 加 ElementPlus；el-dialog 用 `attachTo: document.body`；不得 stub Teleport。

**mock**：`vi.mock('../../api/projects')`，mock `listProjectAttachments`、`uploadProjectAttachment`、`deleteProjectAttachment`、`downloadProjectAttachment`。

| describe/it 名称 | 前置数据 | 断言 |
|---|---|---|
| `describe('ProjectAttachments')` → `it('渲染附件列表')` | listProjectAttachments resolve `{ items: [2条], can_upload: false }` | 表格显示 2 行；文件名、大小、上传人、上传时间正确 |
| `it('空列表显示暂无附件')` | resolve `{ items: [], can_upload: false }` | 显示 el-empty「暂无附件」 |
| `it('can_upload=true 显示上传按钮')` | resolve `{ items: [], can_upload: true }` | 存在「上传附件」按钮 |
| `it('can_upload=false 不显示上传按钮')` | resolve `{ items: [], can_upload: false }` | 不存在「上传附件」按钮 |
| `it('can_manage=true 显示删除按钮')` | props canManage=true；resolve 1 条 | 操作列有「删除」 |
| `it('can_manage=false 不显示删除按钮')` | props canManage=false；resolve 1 条 | 操作列无「删除」 |
| `it('点击下载调用 downloadProjectAttachment')` | resolve 1 条 | 点击「下载」后 mock 被调用，参数正确 |
| `it('点击删除确认后调用 deleteProjectAttachment 并刷新')` | confirmDanger mock resolve true；deleteProjectAttachment resolve | 点击「删除」→ 确认 → mock 被调用 → listProjectAttachments 被再次调用 |
| `it('点击删除取消后不调用')` | confirmDanger mock resolve false | 点击「删除」→ 取消 → deleteProjectAttachment 未被调用 |
| `it('上传成功后刷新列表')` | uploadProjectAttachment resolve；触发 file input change | 上传后 listProjectAttachments 被再次调用 |
| `it('上传失败显示错误消息')` | uploadProjectAttachment reject ApiError('文件类型不允许') | ElMessage.error 被调用 |

---

## 8 明确不准动的地方

- **不新增数据库迁移**。`attachment` 表结构不变。
- **不修改** `apps/api/src/modules/files/files.controller.ts` 的路由和对外行为。
- **不修改** `apps/api/src/modules/files/files.dto.ts`。
- **不修改** `apps/api/src/modules/files/files.repository.ts`。
- **不修改** `apps/api/src/modules/projects/project-access.ts`。
- **不修改** `apps/api/src/modules/projects/projects.dto.ts` 中已有 schema。
- **不修改** `apps/web/src/components/tasks/FileUploader.vue`。
- **不修改** `apps/web/src/utils/confirm.ts`。
- **不修改** `apps/web/src/api/client.ts`。
- **不修改** 甘特图组件 `ProjectGantt.vue` 及其重复的标题和属性面板。
- **不修改** 项目详情页右侧属性面板（`aside.project-detail-aside`）。
- **不删除** 任何已有测试用例。
- **不修改** `apps/api/migrations/` 下任何已有文件。

---

## 9 DoD

### PRJ-09A 后端 DoD

1. `pnpm --filter @rdw/api lint` 通过。
2. `pnpm --filter @rdw/api typecheck` 通过。
3. `pnpm --filter @rdw/api test` 通过，且新增 `projects-attachments.spec.ts` 中所有用例通过。
4. `GET /api/projects/:id/attachments` 返回 `{ items, can_upload }`，items 按 `created_at DESC, id DESC` 排序，can_upload 按「can_manage 且项目未结束」计算。
5. `POST /api/projects/:id/attachments` 接受 multipart 字段 `file`，校验 X-Requested-With、类型白名单、大小限制、魔数，201 返回附件记录，写审计 `project.attachment.upload`（targetType='attachment'），与业务写入同一事务。
6. `GET /api/projects/:id/attachments/:attachmentId/download` 返回文件流，Content-Disposition 按 UTF-8 编码文件名，校验项目可见性和附件归属。
7. `DELETE /api/projects/:id/attachments/:attachmentId` 删除数据库行并删除落盘文件（删不掉只记日志），写审计 `project.attachment.delete`，200 返回 `{ id, deleted: true }`。
8. 权限矩阵全部满足：销售 403、可见无管理 403、不可见 404、completed/cancelled 上传删除 422。
9. `files.service.ts` 对外行为不变（现有 files.spec.ts 全部通过）。
10. 复用规则：类型白名单 14 种、普通 20MB、视频 100MB、魔数校验、文件名清洗、落盘路径 `年/月/uuid.ext`，与 files.service.ts 完全一致。

### PRJ-09B 前端 DoD

1. `pnpm --filter @rdw/web lint` 通过。
2. `pnpm --filter @rdw/web typecheck` 通过。
3. `pnpm --filter @rdw/web test` 通过，且新增 ProjectAttachments.spec.ts 所有用例通过。
4. 项目详情页 el-tabs 末尾有「附件」页签（tab 值 `attachments`），`?tab=attachments` 可直达，切换页签更新 URL query。
5. 附件列表用 el-table 展示文件名、大小（人类可读）、上传人、上传时间、操作列。
6. `can_upload=true` 时显示「上传附件」主按钮，上传中禁用；`can_upload=false` 不显示。
7. 删除用 `confirmDanger` 二次确认，危险操作红色。
8. 错误用后端 message 提示（`ElMessage.error`）。
9. 空列表显示「暂无附件」。
10. 下载经 api 层封装（`downloadProjectAttachment`），不直接写 `window.open` 在组件里。
11. 所有 HTTP 请求只经 `apps/web/src/api/*.ts`。
12. 不使用 `any`、`@ts-ignore`、`v-html`、`window.confirm/prompt/alert`。

## 参考资料（原文）
### docs/requirements.md
~~~
# 需求理解（requirements.md）

> 项目：研发工作台 · 月度工作与积分管理（英文名 rd-workbench）　状态：草稿，待用户确认　版本：v0.1　日期：2026-12-11
> 来源：① 管理手册 V6.1 最终版（`docs/source/管理手册V6.1.md`，1386 行，**需求权威来源**）；② 老板开发要求（`docs/source/老板开发要求.txt` + 两张截图）；③ UI 原型（`docs/source/rd-workbench-prototype.html`，界面与交互照它做，数据不照搬）。
> 标注：`[原文 §x]` 手册/老板文档明确给出（§ 为手册章节）｜`[原型]` 仅原型有、手册没写｜`[建议]` 总管补充的默认，用户可否决｜`[待确认 Qxx]` 见 open-questions.md，确认前不得开发该点。
> 规则编号：`R-<模块>-<序号>`，后面任务卡、测试用例、接口都引用这个编号。

---

## 0. 已拍板的技术决策（用户已确认，不再是问题）

| 项 | 决定 | 来源 |
|---|---|---|
| 后端 | NestJS（Fastify 内核），单体应用 | 用户拍板；老板截图一致 |
| 数据库 | PostgreSQL 18，**直接写 SQL，不用 Prisma 等 ORM** | 用户拍板；老板要求「不要 Prisma，直接操作数据库」 |
| 前端 | Vue 3 + TypeScript + Vite；图表 ECharts；甘特图 frappe-gantt | 老板截图 |
| 定时任务 | pg-boss（以 PostgreSQL 为队列） | 老板截图 |
| 文件存储 | 本地目录 `/www/devman/uploads` | 老板截图 |
| 服务器 | NGINX + PostgreSQL 18；真实可部署 | 老板文档 |
| 测试 | 必须自带测试 | 老板文档 |
| 角色切换 | 去掉原型右上角「视角」切换，改为登录不同账号 | 老板文档 |
| 项目名 | 中文「研发工作台」，英文 `rd-workbench` | 用户拍板 |

> 与之前规范草稿里默认的「Vue 3 + Hono + MySQL」不同，本项目以老板要求为准；monorepo 目录、分层（routes→services→repositories→db）、OpenAPI 做接口契约这些工作方式沿用。

---

## 1. 背景、目标与非目标

**背景** `[原文 §1.1]`：研发部当前 8 人，1～2 年内扩到约 15 人；硬件、ARM 嵌入式 Linux、x86 Windows/BIOS；客户支持随时插入，内容工作容易被研发挤掉。

**要解决的问题** `[原文 §1.2]`：工作量不透明；研发与内容失衡；支持插单打乱计划；管理成本高；评分主观争议多；只做容易的任务刷分；跨月任务算不清；工程师不知道自己差什么；角色/规则不灵活。

**目标** `[原文 §1.3]`：①工作量可见；②A 核心专业是主战场；③每人每月有底线产出（C≥4、D=3）；④计划有弹性；⑤低管理成本（经理 8～9 小时/月，工程师每周 15～20 分钟）；⑥可扩展到 15 人；⑦规则可配置但不随意（版本化、下月生效、不追溯）。

**本次练手系统的交付目标** `[原文 老板文档]`：每人用 AI 编程做出一套，达到原型效果，**真实可部署**，3 天内完成，开发后自建测试。

**成功标准（可检查）** `[建议]`：
- SC-01 五个默认角色分别登录后，菜单、数据范围、按钮与 pages.md 一致；越权访问返回 403 并回到工作台。
- SC-02 手册 §6.3、§8.1、§15.3、§15.4 的示例数字，系统计算结果与手册一致（见本文第 20 节测试向量，全部自动化）。
- SC-03 一个完整月度闭环可在系统里跑通：建计划→确认→锁定→执行→提交证据→验收→生成结算草稿→发布→申诉。
- SC-04 在 NGINX + PostgreSQL 18 的干净服务器上，按部署文档一步步操作能启动并登录。
- SC-05 `lint`、`typecheck`、`test`、`build` 四项检查全绿。

**非目标（明确不做）** `[原文 §1.5]`：不挂钩工资/奖金/绩效系数/调休；不做精细打卡/加班计算；不做公开个人排名/末位淘汰/强制分布；**不做 AI 自动评分/自动验收**；不做完整项目排期引擎（无关键路径、资源自动平衡；项目内仅 FS 前置、插入延期、手工拖拽）；不做五级等级/校准/B-C 超额 50%/正式 SLA 矩阵；不做客户自助门户/外部工单系统。

---

## 2. 术语（同一概念只用一个词）

| 术语 | 定义 | 来源 |
|---|---|---|
| A / B / C / D / W4 | A=核心专业研发交付；B=客户支持；C=技术文档；D=社区互动；W4=协作运营（非计分，只占容量） | §3.1 |
| 固定分 | 工作类型预设的分值，同一类型谁做都一样 | §5.1.1 |
| DoD | 完成定义：交付物+验收标准+证据要求；没有 DoD 不计分 | §5.1.1，§15.6 |
| 开发周期 | 开始日期+截止日期+计划人天+跨月各月计划人天 D_m；任务生效即锁定 | §9.3 |
| 考核月 | 以自然月为单位的月度周期（本文假设=自然月，Q08/Q28） | §3.3 |
| 二值验收 | 通过=100%，不通过=0% | §0，§7.2 |
| 两档反馈 | 正常 / 关注（「异常」档手册自己标注需补设计，本期不做） | §8.2 |
| 实时分数四层 | 已结算 settled / 已确认 confirmed / 待确认 pending / 预计上限 estimated_max | §8.3 |
| KPI 角色 | 能力评价档位（初/中/高级），**不是权限角色** | §3.7 |
| 建议规则 | 系统设置里的「结构化条件+提示词+输出约束」，AI 与规则回退共用 | §8.4 |
| 团队池 | C 文档选题池，全团队共享配额 | §5.3.1 |
| RuleVersion | 规则版本，按生效月生效，不追溯 | §12.5 |

称谓统一：BOSS（总经理）、研发经理、研发组长、工程师、销售；文中「经理」=研发经理 `[原文 §15.6]`。

---

## 3. 角色与权限模型（模块 ROLE）

### 3.1 五个默认角色 `[原文 §2.1–2.6]`

| 角色 | 代码 | 数据范围 | 核心动作 | 不能做 |
|---|---|---|---|---|
| BOSS | boss | 全部 all | 全权限；管理用户/角色/规则/工作类型；解锁结算；直接调整任何任务周期；复核争议 | 修改已发布结算只能生成新版本，不物理覆盖；自审必须标「例外自审」+审计 |
| 研发经理 | manager | 本团队 team | 编制/锁定计划、分派、验收、异常记录、发布结算、处理申诉、审批/直接调整周期 | 不能月中改规则；不能自审；不能公开排名；不能口头改截止日期 |
| 研发组长 | group_leader | 本组 group | 组内任务分配、评审、验收、周期变更审批；可兼工程师 | 不能改全局分值/参数/角色权限；不能跨组；不能发布结算；不能审经理任务；自己任务由经理验收 |
| 工程师 | engineer | 本人 self | 确认计划、更新任务、登记支持/文档/社区、提交验收、申请周期调整、看自己分数、申诉 | 不能验收自己的任务；不能看他人分数；不能直接改自己任务的开发周期 |
| 销售 | sales_ops | 本人相关 related | 提交支持单、提交内容需求、确认客户结果、确认发布 | 不看任何个人分数；不能自行定义 P0/P1；不看团队任务/验收/结算 |

- R-ROLE-01 研发组长、研发经理**不脱产**：保留「我的计划与任务/我的积分与结算/工作建议」等个人菜单，自己也有 A/B/C/D `[原文 §2.7]`。
- R-ROLE-02 BOSS 角色不可变（`is_immutable=true`），权限不能编辑/移除；其余 4 个默认角色可改权限并「恢复默认」；5 个默认角色不能删除 `[原文 §2.7，§12.1]`。
- R-ROLE-03 BOSS 可新建/修改/停用自定义角色（代码、名称、说明、数据范围、功能权限、字段权限）；有在岗用户不能删，有历史数据只能停用并保留快照 `[原文 §2.7]`。
- R-ROLE-04 一人可有一个主角色+多个附加角色；**功能权限取并集，数据范围取最大，字段级隐私规则优先**；菜单与工作台面板取所有角色并集并去重 `[原文 §2.7，§12.2]`。
- R-ROLE-05 用户有效权限 = 角色并集 + 个人授予 − 个人移除，**个人移除优先**；恢复默认=删除个人覆盖；角色变更不冲掉个人覆盖，个人覆盖不写回角色模板 `[原文 §2.7]`。
- R-ROLE-06 数据范围默认取角色最大，可按用户单独覆盖为 self/group/team/related/all；覆盖到 team/all 需二次确认+原因+审计；BOSS 不可覆盖 `[原文 §12.2]`。
- R-ROLE-07 个人权限不能绕过硬规则：`role.manage`/`config.admin`/`score.view.*` 不可个人授予；`score.adjust` 个人授予仅限默认研发组长/研发经理/BOSS `[原文 §12.2]`。
- R-ROLE-08 个人分数查看默认仅研发组长（本组）、研发经理（团队）、BOSS（全部）；BOSS 可向自定义角色授予只读 score.view.group/team（二次确认+审计，销售不可）；`score.view.all` 仅 BOSS `[原文 §2.7]`。
- R-ROLE-09 调分 `score.adjust` 默认研发经理/BOSS；研发组长默认无，BOSS 可授予（二次确认+审计）`[原文 §2.7]`。
- R-ROLE-10 始终保留至少 1 名活跃 BOSS：不能移除/停用最后一个 BOSS，不能停用自己；离职/转岗先指定接任 BOSS 并转交任务、角色、项目 PM/成员，再停用 `[原文 §2.7]`。
- R-ROLE-11 角色变更立即生效并留审计，不影响已发布结算的历史结果 `[原文 §2.7]`。
- R-ROLE-12 内容需求评估/指派/认领权限码 `content.request.review/assign/claim`，可在角色模板、用户个人权限、系统设置「内容需求流程」三处配置；按钮按有效权限显示；BOSS 始终全权限 `[原文 §2.7，§5.3.4]`。默认：评估=研发经理；指派=研发经理/研发组长；认领=工程师/研发组长/研发经理。
- R-ROLE-13 原型的权限编码体系（菜单 key+动作 key+9 个字段权限）与手册权限码不一致，编码方案见 Q19，默认以原型 key 体系为主并补手册码映射。`[待确认 Q19]`

### 3.2 自审与抽查限制 `[原文 §2.8，§7.3，§12.3]`

- R-ROLE-20 除 BOSS「例外自审」（标记+审计）外，任何角色不能验收/抽查自己的任务或 D 记录。
- R-ROLE-21 谁验收谁：组长的任务→研发经理；经理的任务→BOSS 或指定同级经理；BOSS 的任务→经理/同级/BOSS 指定人；研发组长不能审经理的任务；经理可审组长/工程师；跨组需经理授权。
- R-ROLE-22 批量验收/抽查（含 D）自动排除「负责人=审核人」，并提示排除数量。
- R-ROLE-23 周期变更同样禁止自批：直属上级审批；自己的任务不出现在自己的审批队列；批量改期/插单一键确认自动排除自己的任务。
- R-ROLE-24 验收/评价由组长/经理/BOSS 任一首个处理即生效，其他人只读，不逐级审批；结算前经理可重开，BOSS 可覆盖 `[原文 §7.4]`。

### 3.3 字段权限 `[原文 §12.2；原型 FIELD_PERMISSIONS]`

个人分数、客户联系方式、证据附件、审计日志为敏感字段；原型把字段权限落成 9 项：score.self（锁定仅本人）、score.team、score.adjust（敏感）、export.personal、export.team、audit.view（仅 BOSS）、role.manage（仅 BOSS）、backup.restore（仅 BOSS）、settings.ai（仅 BOSS）。导出/查看个人明细必须写日志 `[原文 §2.5]`。

---

## 4. 月度周期与时间线（模块 CYCLE）

| 阶段 | 时间 | 动作 | 来源 |
|---|---|---|---|
| 计划准备 | 上月最后 3 个工作日 | 经理复盘跨月任务、支持量、C 缺口 | §3.3 |
| 计划编制 | 本月第 1 个工作日 | 团队计划会（任务直接在系统创建）；经理/组长编制 | §3.3，§4.1 |
| 计划确认 | 第 1～2 个工作日 | 工程师 1 个工作日内确认/异议；经理 1 个工作日内处理 | §4.4 |
| 锁定 | 第 2 个工作日 | 经理锁定；工程师未确认则**锁定日 18:00 自动锁定**，记录「超时自动锁定」 | §4.1，§4.4 |
| 执行 | 锁定～当月最后 1 个工作日 | 任务、支持、C/D、插单、周期变更、实时分数、建议提醒 | §3.3 |
| 证据截止 | 当月最后 1 个工作日 18:00 | 工程师补证据；迟交当期 0 分，下月经经理确认后补记/按跨月处理 | §7.1 |
| 验收 | 次月第 1～3 个工作日 18:00 | 关键任务全验、常规 20% 抽检；未抽中到截止自动通过 | §7.4 |
| 结算 | 次月第 4～5 个工作日（第 5 个工作日 18:00 前发布） | 生成草稿、异常记录、两档、发布 | §3.3，§7.4 |
| 申诉 | 发布后 3 个工作日 | 首个有权人 2 个工作日内处理，超时提醒/升级 BOSS | §10.2 |
| 归档 | 申诉期结束 | 结算关闭，只读 | §3.3 |

- R-CYCLE-01 所有「工作日」判断来自系统工作日历（节假日/调休）`[原文 §3.5，§12.6]`；日历是 P0 数据。
- R-CYCLE-02 计划锁定即任务生效并锁定开发周期；锁定后不以「当时没说」翻旧账；变更走变更日志 `[原文 §4.4]`。
- R-CYCLE-03 **与原型冲突**：原型把「验收」放在当月 11.26–30、「结算」12.01–02、申诉窗口 7 天，手册是上面这张表。默认以手册为准，窗口天数做成可配置参数。`[待确认 Q08]`

---

## 5. 目标、分值与参数（模块 SCORE-CFG）

### 5.1 固定分值表（19 个默认工作类型）`[原文 §15.2，§12.6]`

| 代码 | 类型 | 类别 | 固定分 | 默认人天 | 验收 |
|---|---|---|---:|---|---|
| A_S | 小任务 | A | 7 | 1.0 | 常规抽检 20% |
| A_M | 中任务 | A | 13 | 2.0 | 常规抽检 20% |
| A_L | 大任务（含超大任务、项目支持转 A） | A | 20 | 3.0～4.0 | 全验 |
| B_S1 | S1 | B | 3 | 0.5 | 抽检 20% |
| B_S2 | S2 | B | 7 | 1.0 | 抽检 20% |
| B_S2L | S2L | B | 13 | 2.0 | 全验 |
| C_TUTORIAL 教程 | C | | 8 | 1.5 | 全验（长文档） |
| C_DEEP 深度文章 | C | | 10 | 1.5 | 全验（长文档） |
| C_EXAMPLE 示例工程 | C | | 8 | 1.5 | 全验（长文档） |
| C_WIKI | C | | 4 | 0.5～1.0 | 抽检 20% |
| C_FAQ | C | | 2 | 0.5 | 抽检 20% |
| C_TROUBLE 排障指南 | C | | 6 | 1.0 | 全验（长文档） |
| C_VIDEO 视频 | C | | 8 | 1.5 | 全验 |
| C_CASE 客户案例 | C | | 6 | 1.0 | 全验（长文档） |
| C_TEST 测试报告 | C | | 5 | 1.0 | 全验 |
| C_TOOL 工具/脚本 | C | | 5 | 1.0 | 全验 |
| C_MAINT 内容维护 | C | | 2 | 0.5 | 全验 |
| C_SHARE 内部分享 | C | | 3 | 0.5 | 全验 |
| D_COMMUNITY | D | | 3 | 按最低量 | 抽查 1 条/人 |

- R-CFG-01 BOSS 可新增/修改/停用工作类型与分值；系统/默认类型只能停用；自定义未被引用才可删除；历史任务保存 `work_type_snapshot`，修改只影响未来任务 `[原文 §12.5]`。
- R-CFG-02 项目支持（B 转 A）按 A-L 20 分，**不设独立类型** `[原文 §3.4]`。
- R-CFG-03 **与原型冲突**：原型只有 9 个工作类型（研发交付/大/小、客户支持、技术文档/长文档、社区互动、协作运营、专项支持 B2），C 类没有 12 种。默认按手册 19 种。`[待确认 Q11]`

### 5.2 目标与最低线 `[原文 §3.4，§4.5，§12.6]`

| 项目 | 默认 | 说明 |
|---|---|---|
| A 目标 | 工程师 45、研发组长 40、研发经理 40、新人 30（前 3 个月）；BOSS/销售不设 | 按角色在系统设置配置；因新人/请假/支持激增/攻坚可调整，需填原因，不追溯已结算月 |
| A 任务数量 | 建议 3～5 项（管理角色 2～4） | 系统警告，不硬阻断；0 项阻断（免考核除外） |
| B | 目标 15，最低 5，不封顶 | 档位分 S1=3/S2=7/S2L=13 |
| C | 团队池人均 4～6（默认 5），个人最低 4，长文档 1～2 篇/月（默认 1） | |
| D | 固定 3 分 | 3 条有效互动或 1 个技术主题 |
| 总分 | 不封顶，最低 0，无 Bonus，无绩效系数 | 不设「个人总分目标 103」 |

- R-CFG-10 **与原型冲突**：原型参数「管理角色 A 目标=25」，手册是 40。默认 40。`[待确认 Q09]`
- R-CFG-11 参数表（抽检 20%、跨月 80/20、缓冲 10%、延期上限 5 天、周期变更 3 次、证据截止、验收/结算/申诉窗口、关注线等）全部按 RuleVersion 生效月存储 `[原文 §12.4–12.5]`。
- R-CFG-12 关键规则（A/B/C/D 目标、工作项分值、跨月比例、抽检比例）修改需二次确认+原因+BOSS 审批；有影响预览（哪些未来月份/用户/报表）；写审计（旧值/新值/原因/生效月/操作人/时间）`[原文 §12.5]`。默认下一考核月生效，不追溯已锁定计划/已发布结算。
- R-CFG-13 恢复默认模板生成新版本，不覆盖历史 `[原文 §12.5]`。

### 5.3 容量与缓冲 `[原文 §3.5]`

```text
标准容量     = round0.5(当月工作日 × 0.90)           // 21 天 → 19.0 人天
个人可用容量 = round0.5(标准容量 × 出勤调整系数)
计划负荷     = Σ(A 人天 + B 预计人天 + C 人天 + D 人天 + 非计分人天)
负荷率       = 计划负荷 / 个人可用容量
缓冲         = round0.5(个人可用容量 × 10%)          // 约 2.0 人天，每人独立、不跨月
```

- R-CAP-01 所有工作量以 0.5 人天为最小颗粒，输入按 0.5 步进；1 人天=8 小时；SLA/会议/管理时间仍按小时/分钟。
- R-CAP-02 周负荷 >110% 红色预警，经理调整；**连续两周 >110% 经理必须降载**；非计分工作上限月容量 15%，超过时经理可下调 A 目标（填原因）。
- R-CAP-03 **与原型冲突**：原型负荷关注线 85%/90%，演示容量 20 人天（=20 个工作日，没乘 0.9）。默认按手册公式和 110%。`[待确认 Q15]`

---

## 6. 项目与任务（模块 TASK / PROJECT）

### 6.1 任务

- R-TASK-01 任务字段：编号（类别前缀+序号，如 A-1132）、标题、所属项目（可无）、优先级、工作类型（快照）、固定分（快照）、负责人、开始/截止（0.5 天粒度）、计划人天、跨月各月 D_m、DoD（逐行，必填）、DoD 模板快照、进度 0–100、状态、证据版本、验收记录。`[原文 §3.6，§7.1，§12.5]`
- R-TASK-02 状态（原型）：未开始 todo / 进行中 active / 阻塞 blocked / 待验收 pending / 已验收 accepted / 已关闭 closed；逾期是派生标记不是状态。手册另有：驳回返工、取消、待确认草稿（跨组指派）。`[建议]` 完整状态机：`draft(待确认) → todo → active ⇄ blocked → pending → accepted`；`pending → rejected(返工回 active)`；任意未验收态可 `cancelled`（冲销预分）；已发布结算后不可改。
- R-TASK-03 优先级 P0–P3：P0 客户停线/量产阻断/重大质量安全/已承诺交付违约（30 分钟内确认）；P1 重点客户/版本发布/重要适配（当天响应，1 个工作日给方案）；P2 产品功能/硬件改版/驱动工具（本周推进）；P3 文档/WIKI/社区/内部改进/技术债（本月完成）。P0/P1 由经理确认，销售不能自行定义 `[原文 §5.1.3]`。**原型只有「普通/紧急」`[待确认 Q14]`**。
- R-TASK-04 WIP：同时进行中的 A 任务+C 主题 ≤2（P0 除外），超 2 项警告，超 3 项需经理确认 `[原文 §5.1.4]`。
- R-TASK-05 进度：工程师每周一更新；3 天未更新提醒，7 天经理介入；阻塞必须写原因和跟进日 `[原文 §5.1.4]`。
- R-TASK-06 工程师可自建 C/D/缺陷/改进任务，需研发经理/组长确认 `[原文 §2.2]`；创建任务不自动计分，只有验收通过才进入本月确认 `[原型]`。
- R-TASK-07 实时分显示规则：任务卡「进行中 最多 +13｜待验收 +13（待确认）｜已验收 +13（已确认）」；跨月任务「已预分 9.6｜本月预计 +6.4｜验收后 +4」`[原文 §8.3]`。

### 6.2 开发周期锁定与变更 `[原文 §9.3，§1.4 原则 9]`

- R-CYCLE-10 任务生效（计划锁定/插单确认/自建确认）即锁定开始/截止/计划人天/跨月分摊；负责人不能自改。
- R-CYCLE-11 负责人在任务未提交验收前可申请变更：填变更前后值、原因 **≥20 字**、影响预览；**每任务最多 3 次（驳回也计数）**；截止顺延每次 1～5 个工作日；同一任务同时仅一条待审批；验收/取消/结算后不能申请。
- R-CYCLE-12 审批：工程师→研发组长（无组长→研发经理）；组长→经理；经理→BOSS；审批人≠负责人；批准写变更日志；拒绝则不变；BOSS 可复核覆盖。超时 2 个工作日提醒审批人+BOSS。
- R-CYCLE-13 上级可直接调整下属任务周期（原因+影响预览+通知负责人+变更日志）；自己的任务必须走申请；BOSS 自任务可直接调整（原因+审计）。
- R-CYCLE-14 系统级联（前置任务/插入宿主/项目暂停恢复）导致的日期重算不走审批，自动处理并留痕；已发布结算月份的 D_m 不追溯，需 BOSS 解锁。
- R-CYCLE-15 延期不改变任务分，不抹掉已发生的逾期记录；P0/P1/固定承诺不自动延期。

### 6.3 项目 `[原文 §3.6]`

- R-PRJ-01 项目是 A 任务的集合，本身不计分；字段：名称、编号、描述、难度 S/M/L/XL、交付 DoD（每行一条）、PM、成员、优先级、状态；计划/实际周期由任务自动算；难度/优先级只用于筛选排序。
- R-PRJ-02 权限：建项目需 project.create；全局 project.manage 管所有项目；**本项目 PM 自动获得本项目 project.manage**（工程师当 PM 同样）。
- R-PRJ-03 成员可看项目全貌/任务/任务分/甘特/里程碑/附件，但不能看他人个人总分/结算；观察者与非成员的直属组长/经理只读且不显示任务分；成员/观察者仅限研发角色，**销售不得加入项目**，只能通过支持单看关联项目支持的有限状态。
- R-PRJ-04 管理权限者（PM/经理/BOSS）可管理成员、新建/编辑/删除/复制项目任务并指派；单项目未取消任务（含插入）≤50；有未取消任务的成员不能直接移除；PM 转交：新 PM 必须是成员或自动入组，旧 PM 降为成员。
- R-PRJ-05 项目有效进度 = Σ(任务有效进度×任务分)/Σ(任务分)；任务有效进度：未验收=自报进度，验收通过=100，驳回=0；完成数=验收通过数/未取消任务总数；取消任务不计；无未取消任务时进度 0，此类项目不能完成只能取消（BOSS 特批需原因+审计）。
- R-PRJ-06 项目完成需所有未取消任务已验收，并逐项勾选交付 DoD；暂停/恢复/取消/重开填原因留记录；暂停期间项目与未完成任务只读，不计逾期/A 完成率/结算；恢复按暂停工作日顺延并重算 D_m；取消时未验收任务 0 分（预分冲销），已验收保留；完成后任务被申诉推翻则项目重开。
- R-PRJ-07 里程碑：接收状态（未开始/已提醒/已确认/已错过）与完成状态分离；到点提醒负责人+PM+成员；2 小时未确认重发、24 小时通知 PM；不影响任务分。
- R-PRJ-08 项目附件：成员可查看/下载，PM/经理/BOSS 可上传/删除；类型/大小限制、鉴权、审计（限制数值 Q07）。
- R-PRJ-09 前置条件（FS，同项目最多 1 个，0～5 工作日滞后）、插入属性（同项目同负责人宿主，最多 2 层，宿主有未完成插入任务不能验收）、甘特拖动规则、计划锁定后变更进入变更预览（手册 P-223，PM 发起，经理/BOSS 确认，PM 不能自确认）、跨组指派待确认草稿——手册写得很细，**原型没有对应界面**。`[待确认 Q18]` 默认放 P2。
- R-PRJ-10 **原型独有**：项目审核状态（待审核/审核退回/审核通过，需 project-review 权限，审核通过后才可新增项目任务）、已删除项目标签。`[原型]` 手册没有这一概念。`[待确认 Q18]`

---

## 7. 月度计划与校验（模块 PLAN）`[原文 §4]`

- R-PLAN-01 计划内容：A 任务（每项 DoD、人天、截止、优先级）；B 只列已知 P0/P1 和重点客户；C 从团队池认领 1～2 项；D 固定 3 分（3 条互动/1 主题/免做）；非计分工作只记人天；跨月任务标记并写月度里程碑/检查点（能拆则拆）。
- R-PLAN-02 计划校验：

| 校验 | 级别 | 规则 |
|---|---|---|
| DoD | **硬阻断** | 每项 A 任务必须有交付物/验收标准/证据要求 |
| A 任务数量 | 警告 | 建议 3～5；>5 警告；0 项阻断（免考核除外） |
| A 计划分 | 警告 | 接近 A 目标；低于目标 80% 提示「计划不足」 |
| A 目标 | 硬校验 | 工程师/组长/经理/新人 >0（免考核除外）；BOSS/销售不适用 |
| C 个人最低 | 警告 | 建议 ≥4，调整月按规则 |
| D 要求 | 硬校验 | 3 条互动/1 主题/免做（调整） |
| 非计分 | 警告 | ≤15% |
| 负荷 | 警告/阻断 | >110% 红色；连续 2 周 >110% 必须降载 |
| P0/P1 主责 | 硬校验 | 请假 >3 天、新人第 1 个月不得排 P0 主责 |
| C 主题 | 阻断 | 无主题不能保存；D 未设置阻断 |

- R-PLAN-03 工程师确认/异议：异议写「范围/时间/分值/依赖/负荷」+理由；经理接受/部分接受/拒绝并说明；锁定后走变更日志不直接改计划（原型有「待确认补充」「变更记录」）。
- R-PLAN-04 特殊月调整 `[原文 §4.5]`：

| 场景 | A 目标 | A 任务 | C 最低 | D |
|---|---|---|---|---|
| 请假 ≤3 天 | 按容量下调 | 上限减 1 | 3 | 可免 |
| 请假 >3 天 | 按可用工作日比例 | 简化 1～3 项 | 2 | 可免 |
| 新人第 1 个月 | 30 | 2 项 | 2 | 可免 |
| 新人第 2 个月 | 30 | 3 项 | 3 | 3 |
| 新人第 3 个月 | 30 | 3～4 项 | 4 | 3 |
| 新人第 4 个月起 | 45 | 3～5 项 | 4 | 3 |
| 攻坚月/支持激增月 | 不变 | 3～5 项 | 3 | 3 |
| 整月请假/免考核 | 0 | 0 | 免 | 免 |

  调整不改变默认目标，记录原因，不追溯已结算月；新人/请假/支持激增月不自动触发关注。原型没有这类设置界面，只在演示数据里写了「新人保护期」。`[待确认 Q23]`

---

## 8. A 核心专业（模块 A）`[原文 §5.1]`

- R-A-01 任务级别 S/M/L → 固定分 7/13/20，默认人天 1.0/2.0/3.0～4.0；超大任务拆子任务仍按 L 计；项目支持转 A 按 20 分、3.0 人天+，关联支持单。
- R-A-02 A 完成率 = A 任务实得分 ÷ max(A 计划分, A 目标)，<60% 关注；A 占比 = A 任务实得分 ÷ 个人总分，<50% 关注；A 计划分含跨月当月分摊；A 计划分 <A 目标 80% 提示「计划不足」。触发只做复盘/沟通，**不扣分**；连续 2 个月触发→经理复盘。
- R-A-03 质量/协作**不单独计分**：质量看验收通过/不通过；协作问题走异常记录（需催促、风险滞后、记录缺失、推诿、不配合、隐瞒风险），事实 ≥20 字、关联任务/工单、发布前可撤销、发布后走申诉；**同一问题只处理一次**，不能既验收 0% 又记质量异常。

## 9. B 客户支持（模块 B）`[原文 §5.2]`

- R-B-01 统一问题池：客户、型号、版本、问题、优先级、负责人、状态、结论；论坛/Discord/销售群问题统一登记；每周 1 名支持主责（8 人阶段）；普通问题每天集中处理 1～2 次，只有 P0/P1 可打断。
- R-B-02 响应等级（首次响应=确认问题、收集信息、说明下一步）：P0 30 分钟～1 小时，4 小时内给方案；P1 2 小时，当天反馈；P2 1 个工作日；P3 1～2 个工作日。
- R-B-03 档位与分值：S1（≤2 小时，无需改代码/改板）3 分无需审批；S2（2 小时～1 天）7 分经理审批；S2L（1～2 天，需改代码/改板/现场）13 分**评估定档，不单独审批**；项目支持（>2 天，形成独立交付）20 分计入 A，经理审批。档位判定的小时/天是**处理时长**，不是工作量输入；计划人天默认 S1 0.5、S2 1.0、S2L 2.0。
- R-B-04 B 目标 15、最低 5、不封顶；低支持月（当月无 B 工单，且每周至少 1 次问题池巡检、无超时首响、记录完整）B=5，经理确认。
- R-B-05 证据必须含根因/动作/验证，缺项不能提交验收（无部分分）；销售/客户确认在验收后，客户未解决可退回；同一问题不重复计分；项目支持转 A 后原单只保留确认；同一问题第 3 次出现提示创建根因任务+WIKI/FAQ。
- R-B-06 现场/夜间支持按实际人天记录，不设倍率，不安排调休；SLA 违约只进异常，不自动扣分。
- R-B-07 销售提单字段：客户、型号、版本、问题、复现、期望时间、联系人；销售 3 个工作日内确认，7 天内可申请重开 `[原文 §2.6，§15.5]`。
- R-B-08 **原型扩展**：支持中心含「内部支持」（W4 不计分，可转 A/转 C），状态机 待评估→待分诊/已领取→处理中→待研发验收→待审核→已关闭/已作废；SLA 显示 S1 15 分钟/S2 2 小时/S2L 4 小时；规则变更演示「S2L 需经理审批」。这三处与手册不一致或手册没写。`[待确认 Q14, Q17]`

## 10. C 技术文档（模块 C）`[原文 §5.3]`

- R-C-01 团队池：人均 4～6（默认 5），个人最低 4；每月初经理确定人均目标和长文档目标（1～2 篇，默认 1），锁定后不调整；同一主题 90 天内不做第二篇（系统提示，经理可放行）。
- R-C-02 多人合作：默认主笔 100%；合作最多 2 人：主笔 60%+审核 40%；不每人拿全分；同一成果不在 C/D 重复计分。
- R-C-03 内容需求流程：销售提交（目标/受众、期望发布时间、类型、参考链接、期望形式；评估前可修改/撤回）→评估→入池→指派或认领（先到先得）→执行→验收→发布→销售确认；提交人不能评估自己的需求；评估超时 2 个工作日提醒、5 个工作日升级 BOSS（可配置）；有权限但数据范围 self 时只看到本人提交的需求。
- R-C-04 C 个人分：`Σ(C 文档分 × 验收结果 × 个人分成)`；长文档 100% 全验，WIKI/FAQ 20% 抽检。团队池配额与合作分成的界面原型没有。`[待确认 Q24]`

## 11. D 社区（模块 D）`[原文 §5.4]`

- R-D-01 D 固定 3 分：3 条有效互动，或 1 个技术主题。有效互动=针对具体技术问题，有可执行方法/步骤/验证/资料链接；有链接/截图；不泄露客户隐私；同一用户同一线程/客户只计一次；C 已计内容不重复。
- R-D-02 经理/组长每月抽查 1 条/人，无效从有效数扣除，不足 3 条 D=0；自己的 D 由上级/同级/BOSS 抽查，批量抽查自动排除本人。
- R-D-03 结算草稿时仍未抽查：满足 3 条/1 主题则自动通过计 3（经理可在发布前改 0）；无记录 D=0。
- R-D-04 渠道连续 2 周无新问题：完成巡检和维护即得 3 分，附巡检记录，经理确认。刷数量/重复/虚假链接按造假处理。

## 12. 跨月任务计分（模块 XM）`[原文 §6]`

```text
P   = 任务总分（固定分）        D = 任务总计划人天
D_m = 该任务在当月计划占用人天（系统按工作日平均分摊，可调整，各月 D_m 合计必须 = D）
already = 此前已预分总和

当月预分   = P × 80% × D_m / D          累计预分 ≤ P × 80%
验收通过月 = P − already                 // 补足剩余 20%
```

- R-XM-01 优先拆里程碑（2～3 个独立交付，各自 DoD/分值/截止）；不能拆才预分。
- R-XM-02 未完成月份自动预分，不需要经理确认完成度；**验收通过当月补足到 P，合计正好 P**（第 1 月即通过则第 1 月发 P，后续不再发）。
- R-XM-03 验收不通过：当月尾款 0，已预分保留，任务继续，后续通过再补足。
- R-XM-04 取消：取消月冲销已预分，月度总分最低 0 不产生负分；个人原因记关注/异常事实，不另扣分。
- R-XM-05 跨月超过 3 个月未完成：经理必须复盘，不得继续预分超过 80%。无 20% 结转上限，不区分外部插入/个人原因/范围变更。
- R-XM-06 跨月任务未到期不计入 A 完成率；到期月按任务总分和验收结果计入；跨月进度落后（实际<计划−10%）进异常看板，不直接进两档。
- R-XM-07 **与原型冲突**：原型 A-1121（13 分，跨月，第 1 月即验收通过）显示「本月先计 10.4 分预分，尾款 2.6 分待结算中心处理」，与 R-XM-02 不同。默认按手册。`[待确认 Q10]`

---

## 13. 证据与验收（模块 ACC）`[原文 §7]`

- R-ACC-01 证据：文字说明 **≥50 字**（做了什么、怎么验证、遗留风险）；链接/附件可选；支持单必须有根因/动作/验证；证据不完整不能提交「待验收」但可保存草稿；提交后验收前可修改（每次留版本），验收后锁定。原型演示数据中有 34～49 字的待验收证据，**属演示数据错误，不照搬**。
- R-ACC-02 伪造证据/抄袭/虚构客户确认：该项 0 分，留审计。
- R-ACC-03 DoD 模板制：创建任务按工作类型自动选默认模板，可换同类型模板；自动填入交付物/验收标准/证据要求（跨月加月度检查点）；可逐项修改、恢复本次创建时模板、重新选模板；任务保存模板快照，模板库后续变更不追溯。
- R-ACC-04 验收方式：P0/P1、大任务、客户交付 100% 全验；常规 A 固定 20% 抽检，未抽中默认通过；C 长文档全验，C 其他 20%；B P0/P1/S2L 全验，B S1/S2 20%；D 抽查 1 条/人。
- R-ACC-05 结果：通过 100% 计分；不通过 0%（必填驳回原因）返工/重新提交；未抽中到验收截止**自动通过**，记录 `auto_pass`；迟交当期 0%，下月按跨月/经理确认。
- R-ACC-06 验收时限：证据截止=当月最后工作日 18:00；验收截止=次月第 3 个工作日 18:00；单条验收提醒=提交后 2 个工作日；结算发布=次月第 5 个工作日 18:00 前；超时提醒经理，抽样任务未验收**阻断结算**，升级 BOSS。
- R-ACC-07 验收人可填领导评价（≤500 字），评价不计分。
- R-ACC-08 验收通过后不可撤回；被申诉/复核推翻走新版本 `[原型：验收通过后不可撤回；补录请走变更记录]`。

---

## 14. 积分、反馈与实时分数（模块 POINT）`[原文 §8.1–8.3]`

```text
A_task   = Σ(当月 A 任务得分)          // 单月：通过=任务分/不通过=0；跨月：当月预分/尾款
B_points = Σ(B 工单分 × 验收结果)       // 低支持月可保底 5
C_points = Σ(C 文档分 × 验收结果 × 个人分成)
D_points = 3 或 0
总分     = max(0, A_total + B_points + C_points + D_points)    // 不封顶；最低 0
A_plan   = Σ(当月 A 任务计划分)；跨月按 D_m/D 分摊
A 完成率 = A_task / max(A_plan, A_target)
A 占比   = A_task / 总分
```

- R-POINT-01 两档反馈：**正常**=A 完成率≥60%、A 占比≥50%、B≥5、C 个人≥4、D 达成、无红线/重大事件；**关注**=A 完成率<60% 或 A 占比<50% 或 B<5 或 C 个人<4 或 D=0 或同类问题当月≥2 次。「异常」档（造假、重大客户影响、重大质量事故、红线）手册标注「需补设计，本期系统不生成」，免考核不计均值/两档。`[待确认 Q13]`
- R-POINT-02 实时分四层（按 period 互斥）：settled=以前月份已发布结算；confirmed=当前 period 的验收通过+跨月预分+已确认 D；pending=已提交待验收/待客户确认/待抽查/待结算；estimated_max=进行中任务按计划完成+跨月本月预计+C/D/B 可补，**按 A/B/C/D 计划分封顶，不计未计划任务**。D 只有抽查通过才从 pending 进 confirmed。上月已结算的跨月预分不再进本月 confirmed。
- R-POINT-03 展示：「已结算（上月）｜本月已确认｜本月待确认｜最多可再得｜预计上限」+「过程参考，以结算为准」；刷新：任务状态/验收/驳回/跨月预分/B-C-D 审核/结算发布后立即更新（无需手动刷新）；规则变更只影响未来月，当前月按锁定规则版本算。
- R-POINT-04 可见性：工程师只看自己；组长看本组；经理看团队；BOSS 全部；销售不看分数。不做个人排名、不做他人对比。
- R-POINT-05 预计 A 完成率（建议用）= (已确认 A 分 + 待确认 A 分) / max(A 计划分, A 目标)，上限 100%，<60% 触发「补 A」建议。

## 15. KPI 角色与月度评价（模块 KPI）`[原文 §3.7]`

- R-KPI-01 KPI 角色是评价档位，不影响菜单/权限/任务分值/原始结算总分。默认 3 个：初级工程师 A30/60、B5/15、C4/10、D3/3，可兑换 85；中级 A45/70、B5/15、C4/10、D3/3，可兑换 95；高级 A60/80、B5/15、C4/10、D3/3，可兑换 105（格式：底线/上限）。
- R-KPI-02 计算：`raw_total=A+B+C+D`；`capped_total=Σmin(类别实际,类别上限)`；`kpi_score=min(capped_total, 可兑换总分)`；原始总分保留用于审计。示例：高级 A90/B15/C10/D3 → raw 118 → capped 108（A 超 10）→ kpi 105（总超 13 不计）。
- R-KPI-03 每个 KPI 角色可配 A/B/C/D 底线/上限、可兑换总分、等级区间；上限须≥底线，可兑换总分须≤四类上限之和；默认区间 A+ 95–105、A 85–94.9、B 75–84.9、C 65–74.9、D <65；A+/A=优秀、B=合格、C/D=未达标。
- R-KPI-04 任一类实际分低于底线→总评「未达标」，即使 KPI 结算分等级更高；KPI 评价不改变原始总分/结算/两档。
- R-KPI-05 绑定：员工在用户管理绑定 1 个 KPI 角色；工程师默认初级、组长默认中级，经理/BOSS 默认不绑定，销售不适用；变更下月生效；仅 BOSS 管理；历史月份评价快照不追溯。
- R-KPI-06 工作建议先补底线再补下一档，不推荐超过类别上限/可兑换总分。
- R-KPI-07 **与原型冲突**：原型 KPI 角色只有四类底线和等级区间（A 区间 85–94 取整），没有上限/可兑换总分，月度得分直接取确认分「最高按 105 显示」。默认实现手册完整公式。`[待确认 Q12]`

---

## 16. 插单与缓冲（模块 INS）`[原文 §9.1–9.2，§9.4]`

- R-INS-01 缓冲=个人可用容量×10%，插单先吃缓冲，每人每月独立不跨月；取消/替换任务可释放缓冲（经理确认）。
- R-INS-02 缓冲不够时计算溢出 O，建议延后 **P3** 任务：X = min(ceil(O), 5) 工作日，单任务单次最多 5 个工作日，延 1 天释放 1 人天；经理一键确认，不确认不延期；命中操作者自己的任务自动排除，生成周期变更申请由直属上级审批；没有可延 P3 时提示容量不足，经理选缩范围/转交/延新任务/接受跨月；写变更日志（日期、插入任务、影响任务、原/新截止、原因、确认人）。
- R-INS-03 P0/P1/固定承诺任务不自动延期；P2 需经理手工调整；经批准的外部插入延期不扣分，个人原因延期记异常/关注不另扣分；普通插单不做依赖级联。

## 17. 异常、申诉、红线（模块 EXC）`[原文 §10]`

- R-EXC-01 异常类型共 15 种：逾期、P0/P1、待验收、缺证据、负荷（>110% 或连续 2 周）、A 完成率/A 占比、B 最低、C 个人、D、SLA 首响超时、跨月进度（实际<计划−10%）、计划未确认（锁定前）、周期变更待审批（超时升级 BOSS）、结算未发布（超过第 5 个工作日）、申诉待处理（超过 2 个工作日升级 BOSS）。关注后的行动项直接在系统里创建任务（A/C/D 或非计分），不另设独立记录。原型异常看板只画了逾期、高风险、待验收超时、负荷、缺证据、关注 6 类。
- R-EXC-02 结算申诉：仅已发布结算可申诉，发布后 3 个工作日内（原型 7 天，Q08）；类别：分值/验收/证据误判/计算/程序；组长/经理/BOSS 任一受理，**维持/驳回首个操作即生效**；2 个工作日未处理提醒/升级；申诉人不能处理自己的申诉；BOSS 可复核/覆盖；不受理纯主观偏好除非事实/程序错误。
- R-EXC-03 任务调分申诉：验收结果产生后可提起，填当前分/申请分/理由/证据；调分需 `score.adjust`；研发组长未授予时「建议调分」转经理/BOSS（状态 escalated，不结案）；经理在结算发布前调分，**BOSS 发布后调分并生成新版本**；原分/新分/原因/证据/审批/审计留存，固定分值表不变；BOSS 解锁重算留日志，原版本保留。
- R-EXC-04 红线（只做记录与处理，不计分）：不伪造证据、不虚报进度、不隐藏风险、不月末倒推、不绕过系统口头改截止日期、不公开个人排名、不把积分当薪酬系数。
- R-EXC-05 **手动异常记录**（经理记录质量/协作异常，事实≥20 字）在原型里没有创建入口。`[待确认 Q13]`

---

## 18. 工作建议、AI 与企业微信（模块 AI / NOTIFY）

### 18.1 工作建议 `[原文 §8.4]`

```text
定时任务（默认每日 09:00，可配置）→ 取每个用户数据快照（仅本人）→ 读取启用且适用的建议规则
→ 拼提示词（规则+数据+输出约束）→ 调用 AI 主/备模型 → 系统校验输出
→ 每人最多 N 条（默认 3）→ 工作台/企微 → 点击/稍后/忽略 → 记录
```

- R-AI-01 规则结构：名称/代码/范围（个人/管理者）/优先级/频率/每人最多条数/启用；结构化条件（字段/操作符/阈值，用于筛选和 AI 失败回退）；提示词；输出约束（允许动作类型、必须引用规则、必须带任务/对象、最多条数）；预置规则不可删除，可停用/复制/恢复默认；版本/审计。
- R-AI-02 **预置 11 条规则**（手册；原型只有 10 条，缺口见 Q02）：

| 优先级 | 建议 | 触发 | 动作 |
|---:|---|---|---|
| 100 | 立即处理 P0/P1 | 有 P0/P1 逾期/风险 | 打开任务/工单 |
| 95 | 确认本月计划 | 计划未确认/未锁定 | 去确认 |
| 90 | 完成任务 X | A 任务 3 天内到期/逾期 | 更新/提交证据 |
| 85 | 补 A 完成率 | 预计 A 完成率 <60% | 打开到期 A 任务 |
| 80 | 补 A 占比 | A 占比 <50% | 优先 A，减少 B/C |
| 80 | 补证据 | 待证据/证据截止 3 天内 | 提交证据 |
| 75 | 补 C | C 个人 <4 | 认领 WIKI/FAQ/教程 |
| 70 | 补 D | D <3 | 登记互动/主题 |
| 70 | 跨月进度落后 | 实际进度 <计划−10% | 更新进度/求助 |
| 65 | 负荷过高 | 负荷 >110% | 与经理沟通/提交周期变更申请 |
| 60 | 补 B 最低 | B<5 且低支持月 | 巡检/接 S1 |

- R-AI-03 展示与交互：工作台显示前 3 条，可「查看全部」；每条写清「缺多少、做什么、预计补多少分」，标 AI/规则来源、依据规则、置信度；点击跳转对应任务/工单/文档池；可「稍后提醒」（1 天/本周）或「本周不再提示」；**P0/P1 不可忽略**；不做个人排名/他人对比。
- R-AI-04 AI 约束：只读本人数据（管理者团队建议需单独配置团队规则）；每条必须引用启用规则和真实对象，预计补分由系统计算；AI 不新增规则外建议、不改分/验收、不自动执行；失败/超时/输出不合法/低置信度→回退规则建议并显示「AI 不可用，规则建议兜底」；任务标题/描述按数据处理防提示词注入；客户信息脱敏；规则/提示词/模型/输入快照哈希/输出/回退原因审计。
- R-AI-05 AI 辅助范围 `[原文 §8.6]`：AI 做辅助判断/建议/摘要/提醒，不自动验收、不自动计分；首次上线 AI 验收/项目洞察/个人建议**默认关闭**，BOSS 启用后生效；C/D 内容可用 AI 预检（人工确认后才改结果）；AI 项目洞察（健康度/风险）PM/经理看。
- R-AI-06 AI 配置：BOSS 配服务商（名称、协议 OpenAI/Anthropic 兼容、Base URL、API Key、超时/重试、模型），默认预置 DeepSeek（`https://api.deepseek.com`，`deepseek-flash` / `deepseek-v4-pro`），Key 由 BOSS 首次配置，未配置不可启用；可加第 2 个及更多服务商；每个 AI 功能配主/备模型；Key 加密存储、**只写不读**、界面只显示掩码、不进日志/导出/提示词；Base URL 仅 HTTPS、禁内网地址；支持测试连接与轮换。原型限制「最多两个服务商、OpenAI 兼容」。**手册里的模型名需用真实调用核对，本次不调用外部 API，故未验证。** `[待确认 Q02]`

### 18.2 通知 `[原文 §8.5，§12.6]`

- R-NOTIFY-01 事件与接收人（手册）：每日 AI 建议（工程师，每天最多 1 次，09:00）；AI 建议失败（工程师+BOSS）；每周建议摘要（周一）；半月 C/D 提醒（每月 15 日）；证据截止提醒（截止前 3/1 天）；周期变更待审批/结果/超时；调分申诉/结果；调分；P0/P1（经理/负责人/备责，即时）；组长/经理异常摘要（每日/每周）。原型通知模板 9 个事件（任务分配/证据提交/验收结果/SLA 到期/计划变更/结算发布/每周待办摘要/建议提醒/工单超时升级）。
- R-NOTIFY-02 约束：建议只发本人，群消息不含个人分数；可配置免打扰，P0/P1/结算发布/申诉截止不受限；同一建议 24 小时内不重复，非紧急建议每周最多 3 条；不发送空摘要；企业微信失败降级站内通知并重试/告警。
- R-NOTIFY-03 企业微信（扫码登录+消息推送）3 天内是否做真实对接 → `[待确认 Q01]`。默认：站内通知真实现，企微只留用户绑定字段与渠道接口。
- R-NOTIFY-04 所有定时任务用 pg-boss：每日 09:00 建议生成；每周一摘要；每月 15 日 C/D 提醒；证据截止提醒；锁定日 18:00 自动锁定；验收截止自动通过；超时升级（验收/周期变更/申诉/评估/结算）；里程碑提醒（2h/24h）；日历同步（如做，Q21）；备份（如做，Q22）。

---

## 19. 配置、版本与初始化（模块 CFG-SYS）`[原文 §12]`

- R-SYS-01 **初始化向导**：首次上线必须由 BOSS 执行，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历（当前年度工作日/节假日/调休）；DoD 模板（A 5 类+C 12 类）；通知模板；建议规则；可选示例月度计划/结算。初始化完成前只允许 BOSS 进设置页，业务页不可用；初始化幂等，重复执行不重复插入；初始化后保留模板基线以便恢复默认。
- R-SYS-02 规则按 RuleVersion 版本化：新版本审批后生成不可变快照；回滚也生成新版本；规则版本与「配置版本」分开记录 `[原型]`。
- R-SYS-03 审计：所有关键操作写审计（旧值/新值/原因/生效月/操作人/时间/结果）；审计只追加，不可编辑删除；导出动作本身也写审计；BOSS 的所有操作都留痕。保留期原型为 24 个月（Q28）。
- R-SYS-04 BOSS 可解锁已结算月份、重算、导出、备份、恢复；修改已发布结算/验收生成新版本，不物理覆盖历史；导出/查看个人明细留日志。
- R-SYS-05 AI 设置、备份/恢复、角色管理、审计查看为 BOSS 专属（settings.ai / backup.restore / role.manage / audit.view）。
- R-SYS-06 用户：账号、姓名、邮箱、手机、企微绑定、角色（多个）、KPI 角色、组织/组、状态；停用只影响登录和新建任务，历史归属保留；有历史数据的账号只能停用不能删除 `[建议，Q28]`。

---

## 20. 核心公式测试向量（必须自动化）

> T-01～T-09 直接来自手册示例；T-10～T-20 是总管按手册规则推演的用例，开发前请抽查。

| 编号 | 输入 | 期望 | 来源 |
|---|---|---|---|
| T-01 | 21 个工作日 | 标准容量 19.0；缓冲 round0.5(19×10%)=2.0 | §3.5 |
| T-02 | 跨月 P=20, D=5；第 1 月 D_m=3 | 当月预分 9.6 | §6.3 |
| T-03 | 同上，第 2 月 D_m=2 | 预分 6.4，累计 16 | §6.3 |
| T-04 | 第 2 月验收通过 | 补 4，合计 20 | §6.3 |
| T-05 | 验收不通过 | 已预分 16 保留，不补 4；后续通过再补足 | §6.3 |
| T-06 | 取消 | 取消月冲销 16，月度总分最低 0 | §6.3 |
| T-07 | 第 1 月即验收通过 | 第 1 月发 20，后续不再发 | §6.3 |
| T-08 | A 46（13+13+20），B 7，C 8，D 3，A 目标 45 | 总分 64；A 完成率 100%（46/46）；A 占比 71.9%；两档=正常 | §15.3–15.4 |
| T-09 | 高级 KPI：A90/B15/C10/D3（上限 80/15/10/3，可兑换 105） | raw 118，capped 108，kpi 105 | §3.7 |
| T-10 | A 实得 20，A 计划 60，A 目标 45 | A 完成率 = 20/max(60,45) = 33.3% → 关注 | §8.1 |
| T-11 | A 计划分 <80%×A 目标 | 提示「计划不足」 | §4.3 |
| T-12 | 总分算式 A+B+C+D 为负（如取消冲销后） | 总分取 max(0, …) | §8.1 |
| T-13 | 缓冲不够，溢出 O=2.3 | X = min(ceil(2.3),5) = 3 个工作日 | §9.2 |
| T-14 | 经理用「批量通过」，选中项含自己的任务 | 自动排除并提示数量 | §7.3 |
| T-15 | 工程师提交证据 49 字 | 拒绝提交验收，可存草稿 | §7.1 |
| T-16 | 周期变更第 4 次申请 | 拒绝（每任务最多 3 次，驳回也计数） | §9.3 |
| T-17 | 工程师改自己任务的截止日期（锁定后） | 拒绝，提示走申请 | §9.3 |
| T-18 | 未抽中的常规 A 任务到验收截止 | 自动通过，记 auto_pass，计满分 | §7.4 |
| T-19 | 多角色用户（组长+工程师） | 菜单/权限取并集，数据范围取最大；个人移除优先 | §2.7 |
| T-20 | 角色未授 `score.adjust` 的组长建议调分 | 状态 escalated，不结案，转经理/BOSS | §10.2 |

---

## 21. 非功能需求（量化，除老板已定的以外均为 `[建议]`）

- 规模：当前 8 人，1～2 年 15 人；任务量级约每人每月 10～30 条；单月任务 ≤ 500 条，证据附件 ≤ 2000 个。无高并发要求，目标 ≤ 30 并发会话。
- 性能：列表/看板接口 p95 < 500 ms（上述数据量）；实时分重算 < 1 s。
- 安全：密码哈希（argon2id/bcrypt）；所有 SQL 参数化；接口逐一鉴权+数据范围过滤；API Key 加密存储；上传类型白名单+大小限制（Q07）；下载鉴权；敏感字段脱敏；审计写入失败则业务回滚（关键操作）。
- 可用性/备份：PostgreSQL 每日备份（Q22）；上传目录随备份。
- 兼容性：桌面 Chrome/Edge 最新两个大版本，≥1280 宽度；移动端不要求 `[建议，原型也是桌面布局]`。
- 国际化/时区：仅简体中文；时区 Asia/Shanghai；数据库存 timestamptz。
- 测试（老板「必须自建测试」）：后端单元+集成测试覆盖第 20 节全部向量与权限/数据范围；关键流程 E2E ≥3 条（计划→验收→结算；跨月；多角色权限）；CI 四项检查（lint/typecheck/test/build）。`[待确认 Q27]`
- 部署：NGINX 静态托管前端并反代 `/api`；Node 进程由 systemd 或 PM2 守护；数据库迁移用纯 SQL 文件顺序执行；`/www/devman/uploads` 持久化 `[待确认 Q04]`。
- 可维护性：OpenAPI 为接口契约；SQL 放 repositories 层集中管理；计分公式放独立纯函数模块（便于测试）。

---

## 22. 领域实体初稿（方案阶段细化，列在这里供检查需求覆盖）

用户 user、角色 role、用户角色 user_role、权限 permission、个人权限覆盖 user_permission_override、组织/组 org_unit、KPI 角色 kpi_role、考核月 period、工作日历 calendar_day、规则版本 rule_version、参数 rule_param、工作类型 work_type、DoD 模板 dod_template、月度计划 monthly_plan（版本/确认/锁定）、计划异议/补充 plan_request、任务 task（含 work_type_snapshot、dod_snapshot）、任务跨月分摊 task_month_alloc（D_m、预分）、任务证据 task_evidence（版本）、附件 attachment、验收记录 acceptance（含 auto_pass）、周期变更申请 cycle_change_request、变更日志 change_log、项目 project、项目成员 project_member、里程碑 milestone、风险 project_risk、支持单 support_ticket、内容需求 content_demand、内容池选题 content_topic、社区互动记录 community_log、申诉/调分 appeal、异常记录 exception_record、结算批次 settlement_batch / 结算行 settlement_row（版本、KPI 快照）、通知 notification（+模板）、建议规则 suggestion_rule、建议 suggestion（+运行记录）、AI 服务商/模型/提示词模板（配置）、审计日志 audit_log、备份记录 backup_record。表名用单数 snake_case `[建议]`。

---

## 23. 原型与手册差异汇总（决策依据：手册为权威；每项都在 open-questions.md 有对应问题）

| # | 项 | 手册 | 原型 | 默认 | 问题 |
|---|---|---|---|---|---|
| 1 | 月度时间线/申诉窗口 | 证据月末 18:00；验收次月第 1–3 工作日；结算第 4–5 工作日；申诉 3 个工作日 | 验收当月 11.26–30；结算 12.01–02；申诉 7 天 | 手册 | Q08 |
| 2 | 管理角色 A 目标 | 40 | 25 | 手册 | Q09 |
| 3 | 跨月验收通过月计分 | 补足全额 | 80% 预分+20% 尾款待结算处理 | 手册 | Q10 |
| 4 | 工作类型 | 19 个 | 9 个（含专项支持 B2） | 手册 | Q11 |
| 5 | KPI | 底线/上限/可兑换总分 | 仅底线+等级 | 手册 | Q12 |
| 6 | 反馈档位 | 两档（异常档待补设计） | 页面写「三档」，实际两档 | 两档 | Q13 |
| 7 | 优先级/SLA | P0–P3；首响按优先级 | 普通/紧急；S1 15 分/S2 2 小时/S2L 4 小时 | 手册 | Q14 |
| 8 | 负荷/容量 | >110% 红；容量=工作日×0.9 | 85%/90% 关注线；容量按工作日 | 手册 | Q15 |
| 9 | 申诉/周期变更 | 三条流程 | 合并一页 5 类型 | 一页+手册流程 | Q16 |
| 10 | 支持流程 | 档位规则；S2L 不审批 | 内部支持；R-022「S2L 需审批」 | 原型状态机+手册档位 | Q17 |
| 11 | 项目 | FS/插入/暂停/附件/跨组/变更预览 | 审核状态/风险/里程碑；无前置/插入 | 原型范围 | Q18 |
| 12 | 权限码 | project.create 等 | 原型 key 体系 | 原型 key+映射 | Q19 |
| 13 | 日历 | 预置年度日历 | 百度日历自动同步 | 手工+预置 | Q21 |
| 14 | 证据字数 | ≥50 | 演示数据 34–49 字可待验收 | 手册 | R-ACC-01 |
| 15 | AI 建议规则 | 11 条 | 10 条 | 手册 11 条 | Q02 |


## 需求变更（12/15 09:34，用户原话）

「日期方面，我想要做到只有一个输入位置，然后可以在里面点击日期，第一次点击为开始，第二次点击为结束」

落地约定（docs/pages.md UI 约定）：所有成对的开始/结束日期输入，统一改成一个日期范围选择框：第一次点击是开始日期，第二次点击是结束日期。提交给后台的字段名和格式不变（仍是 start/end 两个字段），不改后台接口。

## 需求变更（12/15 12:15，用户原话）

「前端可用性很差，你参考一下当下最热门的前端设计帮我把前端改了，风格也要改，不是强制像之前老板提供的」

落地约定：前端 UI 不再强制与老板提供的原型一致，改为参考当下热门 Vue3 后台项目的现代 SaaS 风格；重点是前端可用性和体验。只改 apps/web，后端接口、请求参数和返回字段不变。设计规范见 docs/design/ui-guidelines.md。

## 2026-12-15 14:00 新增需求（用户反馈）
- 草稿和未开始的任务要能编辑：详情页可改标题、优先级、日期、计划人天（负责人、工作类型后端暂不支持修改，描述字段后端没有）。
- 草稿或未开始的任务取消时不需要填原因，用正式确认弹窗；已开始的任务取消时原因选填，也用正式弹窗，不用浏览器自带输入框。
- 详情页上所有浏览器自带弹框（prompt/confirm）换成正式弹窗。
- 前端风格参照 Plane（只模仿布局和样式，不复制源码）：左侧窄侧栏、列表紧凑、状态用小圆点、详情左正文右属性栏且属性可点选行内编辑、灰白中性色、细边框、主色 indigo。

## 2026-12-15 16:21 新增需求（用户反馈）
- 前端全部页面迁移到 Element Plus，按 Plane 风格重做观感和按钮交互（页面不好看、按钮不人性化）。具体口径见 plan.md §18 与 docs/design/ep-migration.md。
- 按钮：主要操作一个主按钮，次要放更多菜单，危险操作红色并确认，无权限按钮隐藏；不得使用浏览器自带 prompt/confirm。
- 结算和积分页默认显示最近一个有数据的月份，而不是当月。
- 负责人、工作类型可编辑，任务新增描述字段（需后端任务）；销售首页不能为空。

~~~

### apps/api/src/modules/files/files.controller.ts
~~~
import '@fastify/cookie';
import '@fastify/jwt';
import '@fastify/multipart';

import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  Inject,
  Param,
  Post,
  Req,
  Res,
  StreamableFile,
  UseFilters,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

import { ERROR_HTTP_STATUS } from '@rdw/shared';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  FileIdParamSchema,
  UploadFieldsSchema,
  type AttachmentRecord,
} from './files.dto';
import { FilesService } from './files.service';

type AuthenticatedRequest = FastifyRequest & { user: SafeUser };

@Catch(AppError, ZodError)
export class FilesHttpExceptionFilter implements ExceptionFilter {
  catch(error: AppError | ZodError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    if (error instanceof AppError) {
      const status = this.mapErrorToStatus(error);
      response.status(status).send({
        code: error.code,
        message: error.message,
        details: error.details,
        requestId: String(request.id ?? ''),
      });
      return;
    }

    response.status(400).send({
      code: 'VALIDATION_FAILED' as const,
      message: '请求参数有误',
      details: {
        errors: error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      },
      requestId: String(request.id ?? ''),
    });
  }

  private mapErrorToStatus(error: AppError): number {
    const details =
      typeof error.details === 'object' && error.details !== null
        ? (error.details as { reason?: unknown })
        : undefined;

    // 写操作缺少 X-Requested-With 头，由业务层显式标记 reason，固定返回 422；其余错误码按契约映射。
    if (details?.reason === 'MISSING_WRITE_HEADER') {
      return 422;
    }

    return ERROR_HTTP_STATUS[error.code] ?? 500;
  }
}

@Controller('files')
@UseFilters(FilesHttpExceptionFilter)
export class FilesController {
  constructor(
    @Inject(FilesService) private readonly filesService: FilesService,
  ) {}

  @Post('upload')
  @RequirePerm()
  async upload(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AttachmentRecord> {
    this.assertWriteRequest(request);
    const user = (request as AuthenticatedRequest).user;

    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';
    const fields: Record<string, string> = {};

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      } else {
        if (typeof part.value === 'string') {
          fields[part.fieldname] = part.value;
        }
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }

    const parsed = UploadFieldsSchema.safeParse({
      owner_type: fields.owner_type,
      owner_id: fields.owner_id,
    });
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '请求参数有误', {
        errors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      });
    }

    reply.status(201);
    return this.filesService.upload(
      { filename, mime, buffer: fileBuffer },
      parsed.data.owner_type,
      parsed.data.owner_id,
      { id: user.id },
      String(request.id ?? ''),
    );
  }

  @Get(':id/download')
  @RequirePerm()
  async download(
    @Param('id', new ZodValidationPipe(FileIdParamSchema)) id: number,
    @Req() request: FastifyRequest,
  ): Promise<StreamableFile> {
    const user = (request as AuthenticatedRequest).user;
    const result = await this.filesService.download(id, { id: user.id });

    const stream = createReadStream(result.absolutePath);
    return new StreamableFile(stream, {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
  }
}

~~~

### apps/api/src/modules/files/files.service.ts
~~~
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, isAbsolute, posix, relative, resolve } from 'node:path';

import { Clock } from '../../common/clock/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { AttachmentRecord, UploadedFileInput } from './files.dto';
import { FilesRepository } from './files.repository';

export interface Actor {
  id: number;
}

const NORMAL_FILE_MAX = 20 * 1024 * 1024;
const VIDEO_FILE_MAX = 100 * 1024 * 1024;

const ALLOWED_MIMES = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'application/zip',
]);

// seeds/permissions.ts 实际未提供专门的 task.edit 权限码；
// 当前种子中唯一真实存在的任务类写权限码为 task.create，故按硬规则使用它，不凭空造 task.edit。
const TASK_WRITE_PERMISSION_CODES: readonly string[] = ['task.create'];

function hasPrefix(buffer: Buffer, prefix: number[]): boolean {
  if (buffer.length < prefix.length) {
    return false;
  }
  return prefix.every((byte, index) => buffer[index] === byte);
}

function matchesMagic(mime: string, buffer: Buffer): boolean {
  if (mime === 'text/plain') {
    // 规格要求 text/plain 无固定魔数，跳过魔数校验，空 buffer 也允许。
    return true;
  }
  if (buffer.length === 0) {
    return false;
  }

  switch (mime) {
    case 'image/jpeg':
      return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return hasPrefix(buffer, [0x47, 0x49, 0x46, 0x38]);
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return hasPrefix(buffer, [0x25, 0x50, 0x44, 0x46]);
    case 'application/msword':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-excel':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-powerpoint':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'video/mp4':
      return (
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]) ||
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70])
      );
    case 'application/zip':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    default:
      return false;
  }
}

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
    @Inject('UPLOAD_DIR') private readonly uploadDir: string,
  ) {}

  async upload(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId?: string,
  ): Promise<AttachmentRecord> {
    if (ownerType !== 'task') {
      throw new AppError('VALIDATION_FAILED', 'owner_type 仅支持 task');
    }

    const ctx = await this.assertTaskAccess(ownerId, actor.id);
    await this.assertCanWriteTask(ownerId, actor.id, ctx.permissions);

    this.assertAllowedMime(file.mime);
    this.assertSizeAllowed(file.mime, file.buffer.length);
    this.assertMagic(file.mime, file.buffer);

    const originalName = this.sanitizeFilename(file.filename);
    const ext = this.extensionFrom(originalName);
    const storedName = this.buildStoredRelativeName(this.clock.now(), ext);
    const absolutePath = this.resolveStoredPath(storedName);
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    try {
      return await this.db.tx(async (q) => {
        const attachment = await this.filesRepository.insertAttachment(q, {
          ownerType,
          ownerId,
          storedName,
          originalName,
          mime: file.mime,
          size: file.buffer.length,
          sha256,
          uploadedBy: actor.id,
        });

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'file.upload',
            targetType: 'attachment',
            targetId: String(attachment.id),
            before: null,
            after: {
              owner_type: ownerType,
              owner_id: ownerId,
              original_name: originalName,
              size: file.buffer.length,
              mime: file.mime,
            },
            result: 'success',
            requestId: requestId ?? null,
          },
          q,
        );

        return attachment;
      });
    } catch (error) {
      await fs.unlink(absolutePath).catch((unlinkError: unknown) => {
        this.logger.warn(
          `附件落盘后数据库写入失败，清理文件失败：${String(unlinkError)}`,
        );
      });
      throw error;
    }
  }

  async download(
    id: number,
    actor: Actor,
  ): Promise<{ record: AttachmentRecord; absolutePath: string }> {
    const record = await this.filesRepository.findAttachmentById(this.db, id);
    if (!record || record.owner_type !== 'task') {
      throw new AppError('NOT_FOUND', '附件不存在或无权访问');
    }

    await this.assertTaskAccess(record.owner_id, actor.id);

    const absolutePath = this.resolveStoredPath(record.stored_name);
    await this.assertFileReadable(absolutePath);

    return { record, absolutePath };
  }

  private async assertTaskAccess(
    taskId: number,
    actorId: number,
  ): Promise<{ permissions: string[]; scopes: string[] }> {
    const ctx = await this.permissionService.getCurrentUserContext(actorId);

    for (const scope of ctx.scopes) {
      const visible = await this.filesRepository.isTaskVisible(
        this.db,
        taskId,
        actorId,
        scope,
      );
      if (visible) {
        return { permissions: ctx.permissions, scopes: ctx.scopes };
      }
    }

    throw new AppError('NOT_FOUND', '任务不存在或无权访问');
  }

  private async assertCanWriteTask(
    taskId: number,
    actorId: number,
    permissions: string[],
  ): Promise<void> {
    const ownerId = await this.filesRepository.findTaskOwnerId(this.db, taskId);
    if (ownerId === null) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    if (ownerId === actorId) {
      return;
    }
    if (
      permissions.some((permission) =>
        TASK_WRITE_PERMISSION_CODES.includes(permission),
      )
    ) {
      return;
    }
    throw new AppError('PERM_FORBIDDEN', '无权限上传附件到该任务');
  }

  private assertAllowedMime(mime: string): void {
    if (!ALLOWED_MIMES.has(mime)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
    }
  }

  private assertSizeAllowed(mime: string, size: number): void {
    const limit = mime.startsWith('video/') ? VIDEO_FILE_MAX : NORMAL_FILE_MAX;
    if (size > limit) {
      throw new AppError('FILE_TOO_LARGE', '文件大小超出限制');
    }
  }

  private assertMagic(mime: string, buffer: Buffer): void {
    if (!matchesMagic(mime, buffer)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
    }
  }

  private sanitizeFilename(filename: string): string {
    const normalized = filename.replace(/\\/g, '/');
    const base = normalized.split('/').pop() ?? '';
    const sanitized = base.replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]/g, '_');
    return sanitized.slice(0, 255) || 'file';
  }

  private extensionFrom(sanitizedFilename: string): string {
    const ext = posix.extname(sanitizedFilename).toLowerCase();
    return ext.startsWith('.') ? ext : '';
  }

  private buildStoredRelativeName(now: Date, ext: string): string {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    return `${year}/${month}/${id}${ext}`;
  }

  private resolveStoredPath(storedName: string): string {
    if (!storedName || storedName.includes('\0')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    if (storedName.includes('\\')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const segments = storedName.split('/');
    if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const normalized = posix.normalize(storedName);
    if (normalized !== storedName) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const absolute = resolve(this.uploadDir, normalized);
    const relativePath = relative(this.uploadDir, absolute);
    if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    return absolute;
  }

  private async assertFileReadable(absolutePath: string): Promise<void> {
    try {
      await fs.stat(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new AppError('NOT_FOUND', '附件文件不存在');
      }
      this.logger.warn(`读取附件文件失败：${String(error)}`);
      throw new AppError('INTERNAL_ERROR', '读取附件文件失败');
    }
  }
}

~~~

### apps/api/src/modules/files/files.repository.ts
~~~
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import type { AttachmentRecord } from './files.dto';

interface AttachmentRow {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  created_at: Date;
}

export interface InsertAttachmentData {
  ownerType: string;
  ownerId: number;
  storedName: string;
  originalName: string;
  mime: string;
  size: number;
  sha256: string;
  uploadedBy: number;
}

const INSERT_ATTACHMENT_SQL = `
  INSERT INTO attachment
    (owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8)
  RETURNING
    id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
`;

const FIND_ATTACHMENT_BY_ID_SQL = `
  SELECT id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
    FROM attachment
   WHERE id = $1
`;

const FIND_TASK_OWNER_ID_SQL = `
  SELECT owner_id
    FROM task
   WHERE id = $1
`;

const TASK_VISIBLE_SELF_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
     AND t.owner_id = $2
`;

const TASK_VISIBLE_ALL_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
`;

const TASK_VISIBLE_GROUP_SQL = `
  SELECT 1
    FROM task t
    JOIN app_user owner ON owner.id = t.owner_id
   WHERE t.id = $1
     AND EXISTS (
           SELECT 1
             FROM app_user actor
             JOIN org_unit actor_org
               ON actor_org.id = actor.org_unit_id AND actor_org.type = 'group'
             JOIN org_unit owner_org
               ON owner_org.id = owner.org_unit_id AND owner_org.type = 'group'
            WHERE actor.id = $2
              AND actor_org.id = owner_org.id
         )
`;

const TASK_VISIBLE_TEAM_SQL = `
  SELECT 1
    FROM task t
    JOIN app_user owner ON owner.id = t.owner_id
   WHERE t.id = $1
     AND EXISTS (
           SELECT 1
             FROM app_user actor
             JOIN org_unit actor_org
               ON actor_org.id = actor.org_unit_id AND actor_org.type = 'team'
             JOIN org_unit owner_org
               ON owner_org.id = owner.org_unit_id AND owner_org.type = 'team'
            WHERE actor.id = $2
              AND actor_org.id = owner_org.id
         )
`;

const TASK_VISIBLE_RELATED_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
     AND (t.owner_id = $2 OR t.created_by = $2)
`;

@Injectable()
export class FilesRepository {
  async insertAttachment(
    q: Queryable,
    data: InsertAttachmentData,
  ): Promise<AttachmentRecord> {
    const result = await q.query<AttachmentRow>(INSERT_ATTACHMENT_SQL, [
      data.ownerType,
      data.ownerId,
      data.storedName,
      data.originalName,
      data.mime,
      data.size,
      data.sha256,
      data.uploadedBy,
    ]);

    const row = result.rows[0];
    if (!row) {
      throw new Error('附件写入失败');
    }
    return row;
  }

  async findAttachmentById(
    q: Queryable,
    id: number,
  ): Promise<AttachmentRecord | null> {
    const result = await q.query<AttachmentRow>(FIND_ATTACHMENT_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findTaskOwnerId(
    q: Queryable,
    taskId: number,
  ): Promise<number | null> {
    const result = await q.query<{ owner_id: number }>(FIND_TASK_OWNER_ID_SQL, [
      taskId,
    ]);
    return result.rows[0]?.owner_id ?? null;
  }

  async isTaskVisible(
    q: Queryable,
    taskId: number,
    actorId: number,
    scope: string,
  ): Promise<boolean> {
    switch (scope) {
      case 'self': {
        const result = await q.query(TASK_VISIBLE_SELF_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'all': {
        const result = await q.query(TASK_VISIBLE_ALL_SQL, [taskId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'group': {
        const result = await q.query(TASK_VISIBLE_GROUP_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'team': {
        const result = await q.query(TASK_VISIBLE_TEAM_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'related': {
        const result = await q.query(TASK_VISIBLE_RELATED_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      default:
        return false;
    }
  }
}

~~~

### apps/api/src/modules/files/files.dto.ts
~~~
import { z } from 'zod';

export const FileIdParamSchema = z.coerce
  .number()
  .int()
  .positive('附件 ID 必须是正整数');
export type FileIdParam = z.infer<typeof FileIdParamSchema>;

export const UploadFieldsSchema = z.object({
  owner_type: z.literal('task'),
  owner_id: z.coerce.number().int().positive('owner_id 必须是正整数'),
});
export type UploadFields = z.infer<typeof UploadFieldsSchema>;

export interface AttachmentRecord {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  created_at: Date;
}

export interface UploadedFileInput {
  filename: string;
  mime: string;
  buffer: Buffer;
}

~~~

### apps/api/src/modules/files/files.module.ts
~~~
import { Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';

import { Clock, clock } from '../../common/clock/clock';
import { loadConfig } from '../../config/env';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [FilesController],
  providers: [
    FilesRepository,
    FilesService,
    { provide: Clock, useValue: clock },
    {
      provide: 'UPLOAD_DIR',
      useFactory: () => loadConfig(process.env).UPLOAD_DIR,
    },
  ],
  exports: [FilesService],
})
export class FilesModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const instance = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    if (!instance.hasPlugin('@fastify/multipart')) {
      await instance.register(multipart, {
        limits: { fileSize: 200 * 1024 * 1024 },
      });
    }
  }
}

~~~

### apps/api/src/modules/evidence/evidence.controller.ts
~~~
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  EvidenceBodySchema,
  type EvidenceBody,
  EvidenceTaskIdParamSchema,
  EvidenceVersionParamSchema,
} from './evidence.dto';
import { EvidenceService } from './evidence.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

// 工程师可为自己任务提交证据；读取接口允许负责人或数据范围内的验收人。
// 权限装饰器统一放在方法级：POST/PUT 仍要求 task.evidence；
// GET 使用 @RequirePerm() 仅要求登录，具体权限和数据范围在 service 中显式判断。
@Controller('tasks')
export class EvidenceController {
  constructor(private readonly evidenceService: EvidenceService) {}

  @Post(':taskId/evidence')
  @RequirePerm('task.evidence')
  @HttpCode(201)
  submit(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Body(new ZodValidationPipe(EvidenceBodySchema)) body: EvidenceBody,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.submit(taskId, request.user.id, body);
  }

  @Put(':taskId/evidence/:version')
  @RequirePerm('task.evidence')
  update(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Param('version', new ZodValidationPipe(EvidenceVersionParamSchema))
    version: number,
    @Body(new ZodValidationPipe(EvidenceBodySchema)) body: EvidenceBody,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.update(taskId, version, request.user.id, body);
  }

  @Get(':taskId/evidence')
  @RequirePerm()
  async list(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Req() request: AuthedRequest,
  ) {
    const items = await this.evidenceService.list(taskId, request.user.id);
    return { items };
  }

  @Get(':taskId/evidence/:version')
  @RequirePerm()
  getVersion(
    @Param('taskId', new ZodValidationPipe(EvidenceTaskIdParamSchema))
    taskId: number,
    @Param('version', new ZodValidationPipe(EvidenceVersionParamSchema))
    version: number,
    @Req() request: AuthedRequest,
  ) {
    return this.evidenceService.getVersion(taskId, version, request.user.id);
  }
}

~~~

### apps/api/src/modules/evidence/evidence.service.ts
~~~
import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import type { Scope, ScopeContext } from '../rbac/scope';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import type { EvidenceBody } from './evidence.dto';
import {
  EvidenceRepository,
  type EvidenceRow,
  type EvidenceTaskRow,
} from './evidence.repository';

const MIN_EVIDENCE_CHARS = 50;
const SUPPORT_REQUIRED_KEYWORDS = ['根因', '动作', '验证'] as const;

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

@Injectable()
export class EvidenceService {
  constructor(
    private readonly db: DbService,
    private readonly repository: EvidenceRepository,
    private readonly periodService: PeriodService,
    private readonly permissionService: PermissionService,
    private readonly crudRepository: TasksCrudRepository,
    private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async submit(
    taskId: number,
    userId: number,
    body: EvidenceBody,
  ): Promise<EvidenceRow> {
    const now = this.clock.now();
    const text = body.text;

    return this.db.tx(async (q) => {
      const task = await this.requireOwnTask(q, taskId, userId);
      if (task.status !== 'active' && task.status !== 'blocked') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中或阻塞的任务可以提交证据',
        );
      }

      this.assertMinimumLength(text);
      this.assertSupportFields(task, text);

      const isLate = await this.isLateSubmission(task.period_month, now);

      await this.repository.lockTask(q, taskId);
      const version = await this.repository.nextVersion(q, taskId);
      const evidence = await this.repository.insertEvidence(q, {
        taskId,
        version,
        text,
        links: body.links ?? [],
        attachmentIds: body.attachmentIds ?? [],
        now,
        isLate,
      });

      await this.repository.updateTaskStatus(q, taskId, 'pending', now);

      await this.auditService.write(
        {
          actorId: userId,
          action: 'evidence.submit',
          targetType: 'task_evidence',
          targetId: String(evidence.id),
          after: { taskId, version, isLate },
        },
        q,
      );

      return evidence;
    });
  }

  async update(
    taskId: number,
    version: number,
    userId: number,
    body: EvidenceBody,
  ): Promise<EvidenceRow> {
    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const task = await this.requireOwnTask(q, taskId, userId);
      if (task.status === 'accepted' || task.status === 'rejected') {
        throw new AppError('RULE_EVIDENCE_LOCKED');
      }

      this.assertMinimumLength(body.text);
      this.assertSupportFields(task, body.text);

      const existing = await this.repository.findVersion(q, taskId, version);
      if (!existing) {
        throw new AppError('NOT_FOUND', '证据版本不存在');
      }

      const isLate = await this.isLateSubmission(task.period_month, now);

      await this.repository.lockTask(q, taskId);
      const nextVersion = await this.repository.nextVersion(q, taskId);
      const evidence = await this.repository.insertEvidence(q, {
        taskId,
        version: nextVersion,
        text: body.text,
        links: body.links ?? existing.links,
        attachmentIds: body.attachmentIds ?? existing.attachment_ids,
        now,
        isLate,
      });

      await this.auditService.write(
        {
          actorId: userId,
          action: 'evidence.update',
          targetType: 'task_evidence',
          targetId: String(evidence.id),
          before: { version: existing.version, text: existing.text },
          after: { version: evidence.version, text: evidence.text, isLate },
        },
        q,
      );

      return evidence;
    });
  }

  async list(taskId: number, userId: number): Promise<EvidenceRow[]> {
    await this.requireReadAccess(this.db, taskId, userId);
    return this.repository.listEvidence(this.db, taskId);
  }

  async getVersion(
    taskId: number,
    version: number,
    userId: number,
  ): Promise<EvidenceRow> {
    await this.requireReadAccess(this.db, taskId, userId);
    const evidence = await this.repository.findVersion(this.db, taskId, version);
    if (!evidence) {
      throw new AppError('NOT_FOUND', '证据版本不存在');
    }
    return evidence;
  }

  private async requireOwnTask(
    q: Queryable,
    taskId: number,
    userId: number,
  ): Promise<EvidenceTaskRow> {
    const task = await this.repository.findTask(q, taskId);
    if (!task || task.owner_id !== userId) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return task;
  }

  private async requireReadAccess(
    q: Queryable,
    taskId: number,
    userId: number,
  ): Promise<EvidenceTaskRow> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const hasWildcard = context.permissions.includes('*');
    const hasTaskEvidence =
      hasWildcard || context.permissions.includes('task.evidence');
    const hasAcceptanceReview =
      hasWildcard || context.permissions.includes('acceptance.review');

    // 二者权限都没有：明确返回 403，不判断任务是否存在，避免泄露存在性。
    if (!hasTaskEvidence && !hasAcceptanceReview) {
      throw new AppError('PERM_FORBIDDEN');
    }

    const task = await this.repository.findTask(q, taskId);
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    // (a) 任务负责人本人可读。
    if (task.owner_id === userId) {
      return task;
    }

    // (b) 非负责人只有验收人且任务负责人在其数据范围内才可读。
    // 持有 task.evidence 但不是负责人且无验收权限：范围不符，按 404 处理。
    if (!hasAcceptanceReview) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const ctx = await this.resolveScope(userId, q, context.scopes);
    const scopedTask = await this.repository.findTaskInScope(q, taskId, ctx);
    if (!scopedTask) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    return scopedTask;
  }

  private async resolveScope(
    userId: number,
    q: Queryable,
    scopes: string[],
  ): Promise<ScopeContext> {
    let best: Scope = 'self';
    for (const value of scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }

    if (best === 'group') {
      const groupIds = await this.crudRepository.listDirectGroupUserIds(q, userId);
      return { userId, scope: best, groupIds };
    }
    if (best === 'team') {
      const teamIds = await this.crudRepository.listTeamUserIds(q, userId);
      return { userId, scope: best, teamIds };
    }
    return { userId, scope: best };
  }

  private assertMinimumLength(text: string): void {
    if ([...text].length < MIN_EVIDENCE_CHARS) {
      throw new AppError('RULE_EVIDENCE_TOO_SHORT');
    }
  }

  private assertSupportFields(task: EvidenceTaskRow, text: string): void {
    if (task.category !== 'B' || task.source_type !== 'support_ticket') {
      return;
    }
    const missing = SUPPORT_REQUIRED_KEYWORDS.filter(
      (keyword) => !text.includes(keyword),
    );
    if (missing.length > 0) {
      throw new AppError('RULE_EVIDENCE_INCOMPLETE', undefined, { missing });
    }
  }

  private async isLateSubmission(
    month: string,
    now: Date,
  ): Promise<boolean> {
    const timeline = await this.periodService.getTimeline(month);
    const dueTime = Date.parse(String(timeline.stages.evidence_due));
    return now.getTime() > dueTime;
  }
}

~~~

### apps/api/src/modules/evidence/evidence.repository.ts
~~~
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import { buildScopeClause, type ScopeContext } from '../rbac/scope';

export interface EvidenceTaskRow {
  id: number;
  owner_id: number;
  category: string;
  source_type: string | null;
  status: string;
  period_month: string;
}

export interface EvidenceRow {
  id: number;
  task_id: number;
  version: number;
  text: string;
  links: string[];
  attachment_ids: string[];
  submitted_at: Date;
  is_late: boolean;
}

const FIND_TASK_SQL = `
  SELECT t.id,
         t.owner_id,
         t.category,
         t.source_type,
         t.status,
         p.month AS period_month
    FROM task t
    JOIN period p ON p.id = t.period_id
   WHERE t.id = $1
`;

const MAX_VERSION_SQL = `
  SELECT COALESCE(MAX(version), 0) + 1 AS next_version
    FROM task_evidence
   WHERE task_id = $1
`;

const INSERT_EVIDENCE_SQL = `
  INSERT INTO task_evidence
    (task_id, version, text, links, attachment_ids, submitted_at, is_late,
     created_at, updated_at)
  VALUES
    ($1, $2, $3, $4::jsonb, $5::jsonb, $6, $7, $6, $6)
  RETURNING id, task_id, version, text, links, attachment_ids, submitted_at, is_late
`;

const UPDATE_TASK_STATUS_SQL = `
  UPDATE task
     SET status = $2,
         updated_at = $3
   WHERE id = $1
`;

const LIST_EVIDENCE_SQL = `
  SELECT id, task_id, version, text, links, attachment_ids, submitted_at, is_late
    FROM task_evidence
   WHERE task_id = $1
   ORDER BY version DESC
`;

const FIND_EVIDENCE_VERSION_SQL = `
  SELECT id, task_id, version, text, links, attachment_ids, submitted_at, is_late
    FROM task_evidence
   WHERE task_id = $1
     AND version = $2
`;

/**
 * 证据读取的范围口径与验收队列 acceptance.repository 完全一致：
 * group/team 范围都是对任务负责人（t.owner_id）做 = ANY(ids) 过滤。
 * 不自行发明新的字段映射。
 */
function evidenceScopeColumns() {
  return {
    ownerCol: 't.owner_id',
    groupCol: 't.owner_id',
    teamCol: 't.owner_id',
  };
}

@Injectable()
export class EvidenceRepository {
  async findTask(q: Queryable, taskId: number): Promise<EvidenceTaskRow | null> {
    const result = await q.query<EvidenceTaskRow>(FIND_TASK_SQL, [taskId]);
    return result.rows[0] ?? null;
  }

  async findTaskInScope(
    q: Queryable,
    taskId: number,
    ctx: ScopeContext,
  ): Promise<EvidenceTaskRow | null> {
    const scope = buildScopeClause(ctx, evidenceScopeColumns(), 2);
    const result = await q.query<EvidenceTaskRow>(
      `${FIND_TASK_SQL} AND ${scope.sql}`,
      [taskId, ...scope.params],
    );
    return result.rows[0] ?? null;
  }

  async lockTask(q: Queryable, taskId: number): Promise<void> {
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
      `evidence:${taskId}`,
    ]);
  }

  async nextVersion(q: Queryable, taskId: number): Promise<number> {
    const result = await q.query<{ next_version: number }>(MAX_VERSION_SQL, [
      taskId,
    ]);
    return result.rows[0]?.next_version ?? 1;
  }

  async insertEvidence(
    q: Queryable,
    input: {
      taskId: number;
      version: number;
      text: string;
      links: string[];
      attachmentIds: string[];
      now: Date;
      isLate: boolean;
    },
  ): Promise<EvidenceRow> {
    const result = await q.query<EvidenceRow>(INSERT_EVIDENCE_SQL, [
      input.taskId,
      input.version,
      input.text,
      JSON.stringify(input.links),
      JSON.stringify(input.attachmentIds),
      input.now,
      input.isLate,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('写入证据失败');
    }
    return row;
  }

  async updateTaskStatus(
    q: Queryable,
    taskId: number,
    status: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_SQL, [taskId, status, now]);
  }

  async listEvidence(q: Queryable, taskId: number): Promise<EvidenceRow[]> {
    const result = await q.query<EvidenceRow>(LIST_EVIDENCE_SQL, [taskId]);
    return result.rows;
  }

  async findVersion(
    q: Queryable,
    taskId: number,
    version: number,
  ): Promise<EvidenceRow | null> {
    const result = await q.query<EvidenceRow>(FIND_EVIDENCE_VERSION_SQL, [
      taskId,
      version,
    ]);
    return result.rows[0] ?? null;
  }
}

~~~

### apps/api/migrations/0005_plan_task.sql
~~~
-- 迁移 0005：期间、计划、任务、证据、验收、周期变更、通知。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table period (
  id bigint generated always as identity primary key,
  month varchar(7) not null unique,
  status text not null check (status in ('draft', 'active', 'locked', 'closed')),
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table monthly_plan (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  status text not null check (status in ('draft', 'confirmed', 'locked')),
  confirmed_at timestamptz,
  locked_at timestamptz,
  locked_by bigint references app_user(id) on delete restrict,
  auto_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_id)
);

create table plan_objection (
  id bigint generated always as identity primary key,
  plan_id bigint not null references monthly_plan(id) on delete restrict,
  scope text not null,
  reason text not null,
  resolution text,
  resolved_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table task_month_alloc (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  month varchar(7) not null,
  plan_days numeric(8,2) not null check (plan_days >= 0),
  prepaid_points numeric(8,2) not null default 0 check (prepaid_points >= 0),
  settled boolean not null default false,
  unique (task_id, month)
);

create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);

create table task_evidence (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  version integer not null default 1,
  text text not null,
  links jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  is_late boolean not null default false,
  unique (task_id, version)
);

create table attachment (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id bigint not null,
  stored_name uuid not null,
  original_name text not null,
  mime text not null,
  size bigint not null check (size > 0),
  sha256 text not null,
  uploaded_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table acceptance (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  reviewer_id bigint not null references app_user(id) on delete restrict,
  result text not null check (result in ('pass', 'fail', 'auto_pass')),
  reason text,
  mode text not null check (mode in ('full', 'sample')),
  is_self_review_exception boolean not null default false,
  decided_at timestamptz not null default now(),
  unique (task_id)
);

create table cycle_change_request (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  applicant_id bigint not null references app_user(id) on delete restrict,
  approver_id bigint references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  count_no integer not null default 1,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  event text not null,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index task_owner_period_idx on task (owner_id, period_id);
create index task_status_due_idx on task (status, due_date);
create index task_period_idx on task (period_id);
create index task_owner_idx on task (owner_id);
create index monthly_plan_period_idx on monthly_plan (period_id);
create index monthly_plan_user_idx on monthly_plan (user_id);
create index task_month_alloc_task_idx on task_month_alloc (task_id);
create index task_evidence_task_idx on task_evidence (task_id);
create index acceptance_task_idx on acceptance (task_id);
create index cycle_change_request_task_idx on cycle_change_request (task_id);
create index notification_user_read_idx on notification (user_id, read_at);

~~~

### apps/api/migrations/0010_attachment_stored_name_text.sql
~~~
-- 附件落盘名实际是「年/月/uuid.ext」相对路径，0005 建表时把 stored_name 定义成了 uuid。
-- 改为 text 保存相对路径，下载时再拼 UPLOAD_DIR，避免路径与列类型冲突。
alter table attachment
  alter column stored_name type text using stored_name::text;

~~~

### apps/api/migrations/0011_attachment_allow_empty.sql
~~~
-- text/plain 允许空文件（规格：空内容不做魔数校验），附件大小下限放宽到 0。
alter table attachment
  drop constraint attachment_size_check;
alter table attachment
  add constraint attachment_size_check check (size >= 0);

~~~

### apps/api/migrations/0021_project.sql
~~~
-- 迁移 0021：项目、成员、状态日志、任务所属项目外键与前置任务字段。
-- 项目为 P1 页面预留能力，本轮先落表；任务由此可关联项目并声明前置任务。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);

update task set project_id = null where project_id is not null;

alter table task add constraint task_project_fk foreign key (project_id) references project(id) on delete restrict;

alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);

create index task_project_idx on task (project_id);
create index task_predecessor_idx on task (predecessor_task_id);

~~~

### apps/api/src/modules/projects/projects.controller.ts
~~~
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  PredecessorPathParamsSchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  SetPredecessorBodySchema,
  type AddProjectMemberBody,
  type PredecessorPathParams,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
  type SetPredecessorBody,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
    @Param(new ZodValidationPipe(PredecessorPathParamsSchema))
    params: PredecessorPathParams,
    @Body(new ZodValidationPipe(SetPredecessorBodySchema))
    body: SetPredecessorBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.setTaskPredecessor(
      request.user,
      params.id,
      params.taskId,
      body,
    );
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Post(':id/complete')
  @HttpCode(200)
  async complete(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectCompleteBodySchema))
    body: ProjectCompleteBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.complete(request.user, id, body?.reason);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  async reopen(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectReopenBodySchema))
    body: ProjectReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.reopen(request.user, id, body?.reason);
  }

  @Post(':id/pause')
  @HttpCode(200)
  async pause(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.pause(request.user, id, body.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body.reason);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
}

~~~

### apps/api/src/modules/projects/projects.service.ts
~~~
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import { addWorkdays, countWorkdays, isWorkday } from './project-workdays';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
  SetPredecessorBody,
} from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
    );
    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const tasks = await this.repository.listGanttTasks(this.db, projectId);

    return {
      project: {
        id: base.id,
        code: base.code,
        name: base.name,
        status: base.status,
      },
      can_manage: access.can_manage,
      tasks,
    };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async pause(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中的项目可以暂停',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'paused',
        now,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'paused',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.pause',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'paused' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async resume(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const shiftedTaskIds: number[] = [];
    const needsManualAdjust: number[] = [];
    let shiftWorkdays = 0;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'paused') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已暂停的项目可以恢复',
        );
      }

      if (current.paused_at === null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '暂停项目缺少暂停时间',
        );
      }

      const now = this.clock.now();
      const pausedDate = this.beijingDate(current.paused_at);
      const nowDate = this.beijingDate(now);
      const calendarMap = await this.loadCalendarMap(q);
      const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);

      shiftWorkdays = countWorkdays(
        pausedDate,
        nowDate,
        isWorkdayWithCalendar,
      );

      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'active',
        null,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'paused',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      if (shiftWorkdays > 0) {
        const candidates = await this.repository.listResumeCandidateTasks(
          q,
          projectId,
        );

        for (const task of candidates) {
          if (task.is_cross_month) {
            needsManualAdjust.push(task.id);
            continue;
          }

          const newStart = addWorkdays(
            task.start_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const newDue = addWorkdays(
            task.due_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const originalMonth = task.due_date.slice(0, 7);

          if (
            newStart.slice(0, 7) === originalMonth &&
            newDue.slice(0, 7) === originalMonth
          ) {
            await this.repository.updateTaskDates(
              q,
              task.id,
              newStart,
              newDue,
              now,
            );
            await this.repository.insertTaskChangeLog(q, {
              taskId: task.id,
              actorId: actor.id,
              before: { startDate: task.start_date, dueDate: task.due_date },
              after: { startDate: newStart, dueDate: newDue },
              reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
              now,
            });
            shiftedTaskIds.push(task.id);
          } else {
            needsManualAdjust.push(task.id);
          }
        }
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.resume',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'paused' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      shifted_task_ids: shiftedTaskIds,
      needs_manual_adjust: needsManualAdjust,
      shift_workdays: shiftWorkdays,
    };
  }

  async cancel(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const cancelledTaskIds: number[] = [];

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active' && current.status !== 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束');
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(
        q,
        projectId,
        'cancelled',
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: current.status,
        toStatus: 'cancelled',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      const cancellableTasks = await this.repository.listCancellableTasks(
        q,
        projectId,
      );
      for (const task of cancellableTasks) {
        await this.repository.updateTaskStatusCancelled(q, task.id, now);
        await this.repository.insertTaskChangeLog(q, {
          taskId: task.id,
          actorId: actor.id,
          before: { status: task.status },
          after: { status: 'cancelled' },
          reason: `项目取消：${normalizedReason}`,
          now,
        });
        cancelledTaskIds.push(task.id);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.cancel',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: current.status },
          after: { status: 'cancelled' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      cancelled_task_ids: cancelledTaskIds,
    };
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeStatusReason(reason: string): string {
    return reason.trim();
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private beijingDate(value: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value);
  }

  private async loadCalendarMap(
    q: Queryable,
  ): Promise<Map<string, string>> {
    const rows = await this.repository.listCalendarDays(q);
    return new Map(rows.map((row) => [row.day, row.kind]));
  }

  private buildIsWorkday(calendarMap: Map<string, string>) {
    return (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind !== undefined) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}

~~~

### apps/api/src/modules/projects/projects.repository.ts
~~~
import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const TEAM_SCOPE_PROJECT_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const GROUP_PROJECT_IN_SCOPE_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const TEAM_PROJECT_IN_SCOPE_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const NEXT_PROJECT_CODE_SQL = `
  SELECT code
    FROM project
   WHERE code ~ '^PRJ-[0-9]+$'
`;

const PROJECT_CODE_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project
     WHERE code = $1
  ) AS exists
`;

const INSERT_PROJECT_SQL = `
  INSERT INTO project
    (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
  RETURNING id
`;

const INSERT_PROJECT_MEMBERS_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  SELECT $1, member_id, 'member', $2
    FROM unnest($3::bigint[]) AS member_id
`;

const UPSERT_PROJECT_MEMBER_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (project_id, user_id) DO UPDATE
    SET member_role = EXCLUDED.member_role
`;

const FIND_PROJECT_FOR_WRITE_SQL = `
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
    FROM project
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_PROJECT_SQL = `
  UPDATE project
     SET name = $2,
         description = $3,
         difficulty = $4,
         priority = $5,
         deliverables = $6::jsonb,
         pm_id = $7,
         updated_at = $8
   WHERE id = $1
`;

const COUNT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

const SOFT_DELETE_PROJECT_SQL = `
  UPDATE project
     SET deleted_at = $2,
         updated_at = $2
   WHERE id = $1
     AND deleted_at IS NULL
`;

const ACTIVE_USER_SQL = `
  SELECT status = 'active' AS active
    FROM app_user
   WHERE id = $1
`;

const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `
  SELECT p.id, p.code, p.name
    FROM project p
   WHERE p.deleted_at IS NULL
     AND p.status = 'active'
     AND (
       $2
       OR p.pm_id = $1
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id = $1
            AND pm.member_role = 'member'
       )
     )
   ORDER BY p.code ASC, p.id ASC
`;

const PROJECT_MEMBER_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project_member
     WHERE project_id = $1
       AND user_id = $2
  ) AS exists
`;

const INSERT_PROJECT_MEMBER_DETAIL_SQL = `
  WITH ins AS (
    INSERT INTO project_member (project_id, user_id, member_role, joined_at)
    VALUES ($1, $2, $3, $4)
    RETURNING project_id, user_id, member_role, joined_at
  )
  SELECT ins.project_id,
         ins.user_id,
         u.display_name,
         ins.member_role,
         ins.joined_at
    FROM ins
    JOIN app_user u ON u.id = ins.user_id
`;

const DELETE_PROJECT_MEMBER_SQL = `
  DELETE FROM project_member
   WHERE project_id = $1
     AND user_id = $2
`;

const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
  ) AS cycle
`;

const UPDATE_TASK_PREDECESSOR_SQL = `
  UPDATE task
     SET predecessor_task_id = $2,
         predecessor_lag_days = $3,
         updated_at = $4
   WHERE id = $1
`;

const LIST_GANTT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
     AND t.status <> 'cancelled'
   ORDER BY t.start_date ASC, t.id ASC
`;

const LIST_PROJECT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.category,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.plan_days,
         CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
   ORDER BY t.start_date ASC, t.id ASC
`;

const COUNT_UNACCEPTED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
     AND status NOT IN ('accepted', 'closed')
`;

const UPDATE_PROJECT_STATUS_SQL = `
  UPDATE project
     SET status = $2,
         updated_at = $3
   WHERE id = $1
     AND deleted_at IS NULL
`;

const UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = `
  UPDATE project
     SET status = $2,
         paused_at = $3,
         updated_at = $4
   WHERE id = $1
     AND deleted_at IS NULL
`;

const LIST_CALENDAR_DAYS_SQL = `
  SELECT day, kind
    FROM calendar_day
   ORDER BY day ASC
`;

const LIST_RESUME_CANDIDATE_TASKS_SQL = `
  SELECT id, start_date, due_date, is_cross_month, status
    FROM task
   WHERE project_id = $1
     AND status IN ('draft', 'todo', 'active', 'blocked')
   ORDER BY id ASC
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_TASK_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'system_adjust', $3::jsonb, $4::jsonb, $5, $6)
`;

const LIST_CANCELLABLE_TASKS_SQL = `
  SELECT id, status
    FROM task
   WHERE project_id = $1
     AND status NOT IN ('accepted', 'closed', 'cancelled')
   ORDER BY id ASC
`;

const UPDATE_TASK_STATUS_CANCELLED_SQL = `
  UPDATE task
     SET status = 'cancelled',
         updated_at = $2
   WHERE id = $1
`;

const INSERT_PROJECT_STATUS_LOG_SQL = `
  INSERT INTO project_status_log
    (project_id, from_status, to_status, reason, actor_id, created_at)
  VALUES
    ($1, $2, $3, $4, $5, $6)
`;

const LIST_PROJECT_STATUS_LOGS_SQL = `
  SELECT psl.id,
         psl.from_status,
         psl.to_status,
         psl.reason,
         psl.actor_id,
         u.display_name AS actor_name,
         psl.created_at
    FROM project_status_log psl
    JOIN app_user u ON u.id = psl.actor_id
   WHERE psl.project_id = $1
   ORDER BY psl.created_at DESC, psl.id DESC
`;

export interface ProjectSummaryRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectDetailBaseRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
  created_at: Date;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
}

export interface ActiveUserRow {
  id: number;
  display_name: string;
}

export interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

export interface ProjectMemberDetailRow {
  project_id: number;
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  joined_at: Date;
}

export interface ProjectTaskRow {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface GanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLogRow {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: Date;
}

export interface ResumeCandidateTaskRow {
  id: number;
  start_date: string;
  due_date: string;
  is_cross_month: boolean;
  status: string;
}

export interface CancellableTaskRow {
  id: number;
  status: string;
}

export interface CalendarDayRow {
  day: string;
  kind: string;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

function escapeLike(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

export class ProjectsRepository {
  async listInScopeProjectIds(
    q: Queryable,
    userId: number,
    scope: 'group' | 'team',
  ): Promise<number[]> {
    const sql =
      scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
    const result = await q.query<{ id: number }>(sql, [userId]);
    return result.rows.map((row) => row.id);
  }

  async isProjectInScope(
    q: Queryable,
    userId: number,
    projectId: number,
    scope: 'group' | 'team',
  ): Promise<boolean> {
    const sql =
      scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
    const result = await q.query<{ in_scope: boolean }>(sql, [
      userId,
      projectId,
    ]);
    return result.rows[0]?.in_scope ?? false;
  }

  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> {
    const {
      userId,
      globalManage,
      canSeeAll,
      inScopeIds,
      status,
      keyword,
    } = filter;

    const params: unknown[] = [userId, globalManage];
    const conditions: string[] = ['p.deleted_at IS NULL'];

    if (!canSeeAll) {
      const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (
        SELECT 1
          FROM project_member pm
         WHERE pm.project_id = p.id
           AND pm.user_id = $1
      ))`;
      let visibilityClause = memberOrPmClause;
      if (inScopeIds.length > 0) {
        params.push(inScopeIds);
        visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
      }
      conditions.push(visibilityClause);
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (keyword) {
      const pattern = `%${escapeLike(keyword)}%`;
      params.push(pattern);
      conditions.push(
        `(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        ($2 OR p.pm_id = $1) AS can_manage,
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member cm
             WHERE cm.project_id = p.id
               AND cm.user_id = $1
               AND cm.member_role = 'member'
          )
        ) AS show_points
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `;

    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetailBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailBaseRow | null> {
    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        p.deliverables,
        p.paused_at,
        p.created_at,
        p.deleted_at,
        pm.member_role
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectDetailBaseRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const sql = `
      WITH members AS (
        SELECT
          u.id AS user_id,
          u.display_name,
          pm.member_role,
          (u.id = p.pm_id) AS is_pm
        FROM project p
        CROSS JOIN app_user u
        LEFT JOIN project_member pm
          ON pm.project_id = p.id
         AND pm.user_id = u.id
        WHERE p.id = $1
          AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
      )
      SELECT
        m.user_id,
        m.display_name,
        COALESCE(m.member_role, 'member') AS member_role,
        m.is_pm,
        (
          SELECT count(*)::int
            FROM task t
           WHERE t.project_id = $1
             AND t.owner_id = m.user_id
             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
        ) AS open_task_count
      FROM members m
      ORDER BY m.user_id ASC
    `;

    const result = await q.query<ProjectMemberRow>(sql, [projectId]);
    return result.rows;
  }

  async findAccessBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const sql = `
      SELECT
        p.pm_id,
        p.deleted_at,
        pm.member_role
      FROM project p
      LEFT JOIN project_member pm
        ON pm.project_id = p.id
       AND pm.user_id = $2
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
    const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
    return result.rows;
  }

  async listProjectOptions(
    q: Queryable,
    userId: number,
    hasProjectEdit: boolean,
  ): Promise<ProjectOptionRow[]> {
    const result = await q.query<ProjectOptionRow>(PROJECT_OPTIONS_SQL, [
      userId,
      hasProjectEdit,
    ]);
    return result.rows;
  }

  async projectMemberExists(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_MEMBER_EXISTS_SQL, [
      projectId,
      userId,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async insertMember(
    q: Queryable,
    input: {
      projectId: number;
      userId: number;
      role: 'member' | 'observer';
      now: Date;
    },
  ): Promise<ProjectMemberDetailRow> {
    const result = await q.query<ProjectMemberDetailRow>(
      INSERT_PROJECT_MEMBER_DETAIL_SQL,
      [input.projectId, input.userId, input.role, input.now],
    );
    return result.rows[0]!;
  }

  async deleteMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<void> {
    await q.query(DELETE_PROJECT_MEMBER_SQL, [projectId, userId]);
  }

  async countActiveTasksForMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,
      [projectId, userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async findTaskForPredecessor(
    q: Queryable,
    projectId: number,
    taskId: number,
  ): Promise<PredecessorTaskRow | null> {
    const result = await q.query<PredecessorTaskRow>(
      FIND_TASK_FOR_PREDECESSOR_SQL,
      [taskId, projectId],
    );
    return result.rows[0] ?? null;
  }

  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
    );
    return result.rows[0]?.cycle ?? false;
  }

  async updateTaskPredecessor(
    q: Queryable,
    taskId: number,
    predecessorTaskId: number | null,
    lagDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_PREDECESSOR_SQL, [
      taskId,
      predecessorTaskId,
      lagDays,
      now,
    ]);
  }

  async listGanttTasks(
    q: Queryable,
    projectId: number,
  ): Promise<GanttTaskRow[]> {
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async listProjectTasks(
    q: Queryable,
    projectId: number,
    showPoints: boolean,
  ): Promise<ProjectTaskRow[]> {
    const result = await q.query<ProjectTaskRow>(LIST_PROJECT_TASKS_SQL, [
      projectId,
      showPoints,
    ]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      category: row.category,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      plan_days: this.toNumber(row.plan_days),
      fixed_points: row.fixed_points === null ? null : this.toNumber(row.fixed_points),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async countUnacceptedTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_UNACCEPTED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async updateProjectStatus(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_SQL, [projectId, status, now]);
  }

  async updateProjectStatusAndPausedAt(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    pausedAt: Date | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL, [
      projectId,
      status,
      pausedAt,
      now,
    ]);
  }

  async listCalendarDays(
    q: Queryable,
  ): Promise<CalendarDayRow[]> {
    const result = await q.query<CalendarDayRow>(LIST_CALENDAR_DAYS_SQL);
    return result.rows;
  }

  async listResumeCandidateTasks(
    q: Queryable,
    projectId: number,
  ): Promise<ResumeCandidateTaskRow[]> {
    const result = await q.query<ResumeCandidateTaskRow>(
      LIST_RESUME_CANDIDATE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [taskId, startDate, dueDate, now]);
  }

  async insertTaskChangeLog(
    q: Queryable,
    input: {
      taskId: number;
      actorId: number;
      before: unknown;
      after: unknown;
      reason: string;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_TASK_CHANGE_LOG_SQL, [
      input.taskId,
      input.actorId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async listCancellableTasks(
    q: Queryable,
    projectId: number,
  ): Promise<CancellableTaskRow[]> {
    const result = await q.query<CancellableTaskRow>(
      LIST_CANCELLABLE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskStatusCancelled(
    q: Queryable,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_CANCELLED_SQL, [taskId, now]);
  }

  async insertStatusLog(
    q: Queryable,
    input: {
      projectId: number;
      fromStatus: ProjectStatus;
      toStatus: ProjectStatus;
      reason: string;
      actorId: number;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_PROJECT_STATUS_LOG_SQL, [
      input.projectId,
      input.fromStatus,
      input.toStatus,
      input.reason,
      input.actorId,
      input.now,
    ]);
  }

  async listStatusLogs(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectStatusLogRow[]> {
    const result = await q.query<ProjectStatusLogRow>(
      LIST_PROJECT_STATUS_LOGS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async projectCodeExists(q: Queryable, code: string): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_CODE_EXISTS_SQL, [
      code,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async nextProjectNumber(q: Queryable): Promise<number> {
    const result = await q.query<{ code: string }>(NEXT_PROJECT_CODE_SQL);
    let max = 0;
    for (const row of result.rows) {
      const suffix = Number(row.code.slice(4));
      if (Number.isFinite(suffix) && suffix > max) {
        max = suffix;
      }
    }
    return max + 1;
  }

  async insertProject(
    q: Queryable,
    input: {
      code: string;
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      pmId: number;
      deliverables: Array<{ text: string; done: boolean }>;
      createdBy: number;
      now: Date;
    },
  ): Promise<{ id: number; code: string }> {
    const result = await q.query<{ id: number; code: string }>(
      INSERT_PROJECT_SQL,
      [
        input.code,
        input.name,
        input.description,
        input.difficulty,
        input.priority,
        input.pmId,
        JSON.stringify(input.deliverables),
        input.createdBy,
        input.now,
      ],
    );
    return result.rows[0]!;
  }

  async insertProjectMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, now, userIds]);
  }

  async upsertProjectMember(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(UPSERT_PROJECT_MEMBER_SQL, [
      projectId,
      userId,
      role,
      now,
    ]);
  }

  async findProjectForWrite(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectForWriteRow | null> {
    const result = await q.query<ProjectForWriteRow>(FIND_PROJECT_FOR_WRITE_SQL, [
      projectId,
    ]);
    return result.rows[0] ?? null;
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    data: {
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      deliverables: Array<{ text: string; done: boolean }>;
      pmId: number;
    },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_SQL, [
      projectId,
      data.name,
      data.description,
      data.difficulty,
      data.priority,
      JSON.stringify(data.deliverables),
      data.pmId,
      now,
    ]);
  }

  async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
  }

  async isActiveUser(q: Queryable, userId: number): Promise<boolean> {
    const result = await q.query<{ active: boolean }>(ACTIVE_USER_SQL, [userId]);
    return result.rows[0]?.active ?? false;
  }

  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }

  private toNumber(value: number | string | null): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
}

~~~

### apps/api/src/modules/projects/projects.module.ts
~~~
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}

~~~

### apps/api/src/modules/projects/project-access.ts
~~~
export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const SCOPE_RANK: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

function isDataScope(value: string): value is DataScope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

/** 判断是否拥有指定权限；'*' 视为拥有全部权限。 */
export function hasPermission(
  permissions: readonly string[],
  code: string,
): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

/** 取数据范围最大值：self < group < team < related < all。 */
export function maxDataScope(scopes: readonly string[]): DataScope {
  let result: DataScope = 'self';
  for (const scope of scopes) {
    if (isDataScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[result]) {
      result = scope;
    }
  }
  return result;
}

/**
 * 项目访问权限纯函数。判定顺序必须与规格 6.2 一致：
 * 软删 → 全局管理 → PM → 成员 → 数据范围。
 */
export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } =
    input;

  if (deleted) {
    return { visible: false, can_manage: false, show_points: false };
  }

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return { visible: false, can_manage: false, show_points: false };
}

~~~

### apps/api/src/modules/projects/projects.dto.ts
~~~
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});

export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type ProjectMemberPathParams = z.infer<
  typeof ProjectMemberPathParamsSchema
>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).optional().default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z
    .array(z.number().int().positive())
    .max(100)
    .optional()
    .default([]),
  deliverables: z.array(z.string().trim()).optional().default([]),
});

export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;

const ProjectDeliverableSchema = z.object({
  text: z.string().trim(),
  done: z.boolean(),
});

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z.array(ProjectDeliverableSchema).optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });

export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;

export const ProjectCompleteBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectCompleteBody = z.infer<typeof ProjectCompleteBodySchema>;

export const ProjectReopenBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectReopenBody = z.infer<typeof ProjectReopenBodySchema>;

export const ProjectStatusReasonSchema = z.object({
  reason: z.string().trim().min(2).max(500),
});

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

~~~

### apps/api/src/modules/audit/audit.service.ts
~~~
import { Injectable } from '@nestjs/common';

import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

/** 审计日志写入条目。 */
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}

/** 敏感字段名（不区分大小写，递归匹配对象键名）。 */
const SENSITIVE_FIELDS = [
  'password',
  'passwordhash',
  'apikey',
  'apikeyciphertext',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
] as const;

const INSERT_AUDIT_SQL = `
  INSERT INTO audit_log
    (actor_id, action, target_type, target_id, before, after, reason, result, request_id)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9)
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 审计服务：在业务事务内写入审计日志。
 * 敏感字段在写入前脱敏为 '***'。
 */
@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  /**
   * 写入一条审计日志。
   * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
   */
  async write(entry: AuditEntry, q?: Queryable): Promise<void> {
    const queryable = q ?? this.db;
    const before = this.stringifyJsonb(this.redact(entry.before));
    const after = this.stringifyJsonb(this.redact(entry.after));

    await queryable.query(INSERT_AUDIT_SQL, [
      entry.actorId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      before,
      after,
      entry.reason ?? null,
      entry.result ?? null,
      entry.requestId ?? null,
    ]);
  }

  /**
   * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
   */
  private redact(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redact(item));
    }

    if (isRecord(value)) {
      const result: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const normalizedKey = key.toLowerCase();
        result[key] = SENSITIVE_FIELDS.includes(
          normalizedKey as (typeof SENSITIVE_FIELDS)[number],
        )
          ? '***'
          : this.redact(item);
      }
      return result;
    }

    return value;
  }

  private stringifyJsonb(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    return JSON.stringify(value);
  }
}

~~~

### apps/api/AGENTS.md
~~~
# apps/api/AGENTS.md — 后端规则（NestJS + Fastify + PostgreSQL 18 原生 SQL）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补后端特有规则。

## 1. 分层（强制）
`controller → service → repository → db`
- **controller**：参数校验（zod）、鉴权装饰器、调用 service、组装响应；不写 SQL，不写业务规则。
- **service**：业务规则、编排、**事务（`db.tx`）**、审计、通知；只依赖 repository 与 `packages/shared` 引擎；不依赖 HTTP 上下文。
- **repository**：**唯一**接触 `pg` 的地方；每个方法接收 `Queryable`（连接池或事务连接）；SQL 写成命名常量；不含业务规则。
- 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）在 `packages/shared`，**不得在 service 里重写一份**。

## 2. SQL 规则
1. 全部参数化：`db.query(sql, [params])`；**禁止模板字符串/拼接把变量放进 SQL**。
2. 动态排序/筛选字段通过白名单映射；`IN` 用 `= ANY($1)`；分页用 `LIMIT/OFFSET` 参数。
3. 所有列表/详情查询必须经过 `buildScopeClause`（数据范围），不得绕过。
4. 并发敏感操作（认领、验收、发布、锁定）用 `SELECT … FOR UPDATE` 或带状态条件的 `UPDATE … WHERE status = $n`，并检查影响行数。
5. 迁移：`apps/api/migrations/NNNN_说明.sql` **只新增，不修改已有文件**；每个文件一个事务；先改 `docs/architecture/data-model.md`；破坏性变更用「扩展→迁移数据→收缩」。表名单数 snake_case，主键 `bigint generated always as identity`，时间 `timestamptz`，枚举用 `text + CHECK`。
6. 类型解析器在 `db/` 统一配置：`date`→`'YYYY-MM-DD'` 字符串，`numeric`/`bigint`→`number`。

## 3. 接口规则
- 前缀 `/api`，无 `/v1`。接口以 `docs/api/openapi.yaml` 为准，**先改 `docs/api/paths/<模块>.yaml` 再写代码**。
- 成功：单资源直接返回对象，创建 `201`，无内容 `204`；列表 `{items,page,pageSize,total}`（`page` 从 1，`pageSize` 默认 20 最大 100，`sort` 白名单，`-` 为降序）。
- 错误统一 `{code,message,details?,requestId}`；`message` 中文可展示；新增错误码先改契约；不泄露堆栈、SQL、账号是否存在。
- 全局守卫默认拒绝：每个路由必须有 `@RequirePerm('…')` 或显式 `@Public()`；权限、数据范围、自审限制在后端独立判断，**不信任前端**。
- 写操作要求 `X-Requested-With: rdw`；Cookie `rdw_session`（HttpOnly，SameSite=Lax）。

## 4. 业务红线（来自手册，写错即事故）
- 自审禁止：任何验收/抽查/审批不得由本人处理（BOSS 例外必须标记并写审计）；批量操作自动排除自己的任务。
- 个人移除权限优先；`role.manage`/`config.admin`/`score.view.*` 不可个人授予；BOSS 角色不可变；至少保留一个活跃 BOSS。
- 已发布结算只读，修改只能生成新版本；审计日志只追加（数据库触发器强制）。
- 周期变更：原因 ≥20 字、每任务最多 3 次（驳回也计数）、直属上级审批、审批人≠申请人。
- 证据说明 ≥50 字才能提交验收；验收通过后不可撤回。
- 积分按需推导，不建账本表；跨月预分/补足按 `packages/shared/engine/cross-month`。
- AI 通道默认关闭；Key 用 AES-256-GCM 加密，接口只返回 `****last4`；Base URL 仅 HTTPS 且拒绝内网地址；开发/测试不得真实调用。

## 5. 安全与日志
- 密码 argon2id；登录失败不泄露账号存在性；5 次错误锁 15 分钟。
- 上传：类型白名单+魔数校验+大小限制；uuid 文件名；下载鉴权并校验数据范围；防路径穿越。
- 日志用结构化日志并带 `requestId`；**不记录**密码、Key、Cookie、完整提示词、客户联系方式。
- 业务时间只用 `Clock`；定时任务（pg-boss）处理函数是接收 `now` 的普通方法，必须幂等。

## 6. 测试
- 单元：`packages/shared`（引擎/权限解析），每个测试向量 `it("T-xx …")`。
- 集成：Vitest + 真实 PostgreSQL 18（`TEST_DATABASE_URL`）；每个测试文件独立库/schema；未配置数据库时集成测试必须**明确报告未运行**，不得静默通过。
- 每个 DoD 条目对应至少一个测试名；权限类接口必须覆盖「未登录 401 / 无权限 403 / 越范围 404」。
- 命令：`pnpm --filter @rdw/api test`、`pnpm --filter @rdw/api test -t "<名>"`。

## 7. 目录
`src/modules/<领域>/{*.controller,*.service,*.repository,*.dto,*.module}.ts`、`src/common/`、`src/db/`、`src/jobs/`、`src/config/`；`migrations/`、`seeds/`、`scripts/`、`test/`。

~~~

### apps/api/test/files.spec.ts
~~~
import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { AuthGuard } from '../src/common/guards/auth.guard';
import { Clock } from '../src/common/clock/clock';
import { DbModule } from '../src/db/db.module';
import { DB_POOL } from '../src/db/db.tokens';
import { AuthModule } from '../src/modules/auth/auth.module';
import { FilesModule } from '../src/modules/files/files.module';
import { FilesService } from '../src/modules/files/files.service';
import { RbacModule } from '../src/modules/rbac/rbac.module';
import { hashPassword } from '../src/modules/auth/password';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import { loadConfig } from '../src/config/env';

interface IdRow {
  id: number;
}

interface UserFixture {
  id: number;
  username: string;
}

@Module({
  imports: [DbModule, RbacModule, AuthModule, FilesModule],
  providers: [{ provide: APP_GUARD, useExisting: AuthGuard }],
})
class FilesTestModule {}

const ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'UPLOAD_DIR'] as const;
type EnvKey = (typeof ENV_KEYS)[number];
const savedEnv: Partial<Record<EnvKey, string | undefined>> = {};

for (const key of ENV_KEYS) {
  savedEnv[key] = process.env[key];
}

function restoreEnv(): void {
  for (const key of ENV_KEYS) {
    const saved = savedEnv[key];
    if (saved === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = saved;
    }
  }
}

let db: TestDatabase;
let app: NestFastifyApplication;
let fastify: FastifyInstance;
let tmpDir: string;
let passwordHash: string;
let owner: UserFixture;
let editor: UserFixture;
let viewer: UserFixture;
let stranger: UserFixture;
let taskId: number;

let ownerCookie: string;
let editorCookie: string;
let viewerCookie: string;
let strangerCookie: string;

const BOUNDARY = '----rdwfilesboundary';

function cookieForUser(
  userId: number,
  username: string,
  tokenVersion = 1,
): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: tokenVersion });
  return `rdw_session=${token}`;
}

function createMultipartBody(
  fileName: string,
  mime: string,
  content: Buffer,
  fields: Record<string, string>,
): Buffer {
  const chunks: Buffer[] = [];

  chunks.push(Buffer.from(`--${BOUNDARY}\r\n`));
  chunks.push(
    Buffer.from(
      `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n`,
    ),
  );
  chunks.push(Buffer.from(`Content-Type: ${mime}\r\n\r\n`));
  chunks.push(content);
  chunks.push(Buffer.from('\r\n'));

  for (const [name, value] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${BOUNDARY}\r\n`));
    chunks.push(Buffer.from(`Content-Disposition: form-data; name="${name}"\r\n\r\n`));
    chunks.push(Buffer.from(value));
    chunks.push(Buffer.from('\r\n'));
  }

  chunks.push(Buffer.from(`--${BOUNDARY}--\r\n`));
  return Buffer.concat(chunks);
}

async function uploadBuffer(
  fileName: string,
  mime: string,
  content: Buffer,
  cookie: string,
  includeWriteHeader = true,
) {
  const payload = createMultipartBody(fileName, mime, content, {
    owner_type: 'task',
    owner_id: String(taskId),
  });

  return fastify.inject({
    method: 'POST',
    url: '/api/files/upload',
    headers: {
      cookie,
      ...(includeWriteHeader ? { 'x-requested-with': 'rdw' } : {}),
      'content-type': `multipart/form-data; boundary=${BOUNDARY}`,
    },
    payload,
  });
}

async function downloadFile(
  id: number,
  cookie?: string,
) {
  return fastify.inject({
    method: 'GET',
    url: `/api/files/${id}/download`,
    headers: cookie ? { cookie } : {},
  });
}

async function insertRole(code: string, dataScope: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $2, $3)
     ON CONFLICT (code) DO NOTHING`,
    [code, code, dataScope],
  );
}

async function insertPermission(code: string): Promise<void> {
  await db.pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function grantPermission(userId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO user_permission_override (user_id, permission_id, effect)
     SELECT $1, id, 'grant'
       FROM permission
      WHERE code = $2`,
    [userId, code],
  );
}

async function insertUser(
  username: string,
  roleCode: string,
): Promise<UserFixture> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $2, $3, 1)
     RETURNING id`,
    [username, username, passwordHash],
  );
  const id = result.rows[0]?.id;
  if (!id) {
    throw new Error('插入测试用户失败');
  }

  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [id, roleCode],
  );

  return { id, username };
}

async function insertTask(ownerId: number): Promise<number> {
  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status)
     VALUES ($1, $2)
     RETURNING id`,
    ['2026-12', 'active'],
  );
  const periodId = periodResult.rows[0]?.id;
  if (!periodId) {
    throw new Error('插入 period 失败');
  }

  const taskResult = await db.pool.query<IdRow>(
    `INSERT INTO task (
       task_no, title, owner_id, category, work_type_code,
       work_type_snapshot, fixed_points, priority, status,
       start_date, due_date, plan_days, dod_snapshot, created_by, period_id
     ) VALUES (
       $1, $2, $3, $4, $5,
       $6::jsonb, $7, $8, $9,
       $10, $11, $12, $13::jsonb, $14, $15
     )
     RETURNING id`,
    [
      `T-FILE-${randomBytes(4).toString('hex')}`,
      '文件服务测试任务',
      ownerId,
      'A',
      'dev',
      '{"name":"开发"}',
      10,
      'P1',
      'active',
      '2026-12-01',
      '2026-12-31',
      2,
      '{"criteria":[]}',
      ownerId,
      periodId,
    ],
  );
  const id = taskResult.rows[0]?.id;
  if (!id) {
    throw new Error('插入 task 失败');
  }
  return id;
}

beforeAll(async () => {
  tmpDir = mkdtempSync(join(tmpdir(), 'rdw-files-'));
  process.env.UPLOAD_DIR = tmpDir;

  db = await createTestDatabase();
  process.env.DATABASE_URL = db.url;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');

  passwordHash = await hashPassword('TestPass123');

  const moduleRef = await Test.createTestingModule({
    imports: [FilesTestModule],
  })
    .overrideProvider(DB_POOL)
    .useValue(db.pool)
    .overrideProvider(Clock)
    .useValue(new Clock(() => new Date('2026-12-05T00:00:00Z')))
    .compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'test-request-id' }),
  );
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpExceptionFilter());
  await app.init();
  fastify = app.getHttpAdapter().getInstance();

  await insertRole('owner_role', 'self');
  await insertRole('all_role', 'all');
  await insertPermission('task.create');

  owner = await insertUser('files_owner', 'owner_role');
  editor = await insertUser('files_editor', 'all_role');
  viewer = await insertUser('files_viewer', 'all_role');
  stranger = await insertUser('files_stranger', 'owner_role');

  await grantPermission(editor.id, 'task.create');
  taskId = await insertTask(owner.id);

  ownerCookie = cookieForUser(owner.id, owner.username);
  editorCookie = cookieForUser(editor.id, editor.username);
  viewerCookie = cookieForUser(viewer.id, viewer.username);
  strangerCookie = cookieForUser(stranger.id, stranger.username);
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
  rmSync(tmpDir, { recursive: true, force: true });
  restoreEnv();
}, 120000);

describe('storage path', () => {
  it('默认存储根目录来自 UPLOAD_DIR', () => {
    const config = loadConfig({
      DATABASE_URL: 'postgres://u:p@localhost:5432/db',
      JWT_SECRET: 'a'.repeat(32),
      APP_SECRET: 'b'.repeat(32),
    });

    expect(config.UPLOAD_DIR).toBe('/www/devman/uploads');
  });

  it('上传按年月分子目录且 uuid 文件名', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('ok.png', 'image/png', png, ownerCookie);

    expect(res.statusCode).toBe(201);
    const body = res.json<{ stored_name: string }>();
    expect(body.stored_name).toMatch(/^2026\/12\/[0-9a-f-]{36}\.png$/);

    const absolute = join(tmpDir, body.stored_name);
    expect(existsSync(absolute)).toBe(true);
  });
});

describe('upload limits', () => {
  it('普通文件超过 20MB 抛 FILE_TOO_LARGE', async () => {
    const big = Buffer.alloc(21 * 1024 * 1024, 'a');
    const res = await uploadBuffer('big.txt', 'text/plain', big, ownerCookie);

    expect(res.statusCode).toBe(413);
    expect(res.json<{ code: string }>().code).toBe('FILE_TOO_LARGE');
  }, 30000);

  it('视频超过 100MB 抛 FILE_TOO_LARGE', async () => {
    const service = app.get(FilesService);
    const assertSize = (
      service as unknown as {
        assertSizeAllowed: (mime: string, size: number) => void;
      }
    ).assertSizeAllowed.bind(service);

    expect(() => assertSize('video/mp4', 101 * 1024 * 1024)).toThrow(
      '文件大小超出限制',
    );
  });

  it('类型不在白名单抛 FILE_TYPE_NOT_ALLOWED', async () => {
    const res = await uploadBuffer(
      'bad.exe',
      'application/x-msdownload',
      Buffer.from('abc'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });
});

describe('magic number', () => {
  it('伪造扩展名（jpg 但内容为文本）抛 FILE_TYPE_NOT_ALLOWED', async () => {
    const res = await uploadBuffer(
      'fake.jpg',
      'image/jpeg',
      Buffer.from('hello world'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('正确 PNG 魔数通过', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('ok.png', 'image/png', png, ownerCookie);

    expect(res.statusCode).toBe(201);
  });

  it('text/plain 跳过魔数校验，空文件也通过', async () => {
    const res = await uploadBuffer(
      'empty.txt',
      'text/plain',
      Buffer.alloc(0),
      ownerCookie,
    );

    expect(res.statusCode).toBe(201);
  });
});

describe('download authz', () => {
  let attachmentId: number;

  beforeAll(async () => {
    const res = await uploadBuffer(
      'hello.txt',
      'text/plain',
      Buffer.from('hello'),
      ownerCookie,
    );

    expect(res.statusCode).toBe(201);
    attachmentId = res.json<{ id: number }>().id;
  });

  it('未登录下载返回 401', async () => {
    const res = await downloadFile(attachmentId);
    expect(res.statusCode).toBe(401);
    expect(res.json<{ code: string }>().code).toBe('AUTH_UNAUTHENTICATED');
  });

  it('无数据范围用户下载他人任务附件返回 404', async () => {
    const res = await downloadFile(attachmentId, strangerCookie);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('owner 下载成功且不需要 X-Requested-With', async () => {
    const res = await downloadFile(attachmentId, ownerCookie);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBe('hello');
  });

  it('路径穿越 stored_name 被拒', async () => {
    const inserted = await db.pool.query<IdRow>(
      `INSERT INTO attachment (
         owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by
       ) VALUES (
         'task', $1, '../evil.txt', 'evil.txt', 'text/plain', 4, 'abc', $2
       )
       RETURNING id`,
      [taskId, owner.id],
    );
    const maliciousId = inserted.rows[0]?.id;
    if (!maliciousId) {
      throw new Error('插入恶意附件失败');
    }

    const res = await downloadFile(maliciousId, ownerCookie);
    expect(res.statusCode).toBe(415);
    expect(res.json<{ code: string }>().code).toBe('FILE_TYPE_NOT_ALLOWED');
  });

  it('可见但无写权用户上传返回 403', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('viewer.png', 'image/png', png, viewerCookie);

    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('授予任务编辑权限的非 owner 上传返回 201', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await uploadBuffer('editor.png', 'image/png', png, editorCookie);

    expect(res.statusCode).toBe(201);
  });

  it('上传缺少 X-Requested-With 返回 422', async () => {
    const res = await uploadBuffer(
      'missing.txt',
      'text/plain',
      Buffer.from('x'),
      ownerCookie,
      false,
    );

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });
});

~~~

### apps/api/test/projects-members.spec.ts
~~~
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let managerId!: number;
let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eCId!: number;
let eDId!: number;
let eEId!: number;
let salesId!: number;
let otherPmId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let periodId!: number;

const BOSS = 'pm2_boss';
const MANAGER = 'pm2_manager';
const GROUP_LEADER = 'pm2_group_leader';
const EA = 'pm2_ea';
const EB = 'pm2_eb';
const EC = 'pm2_ec';
const ED = 'pm2_ed';
const EE = 'pm2_ee';
const SALES = 'pm2_sales';
const OTHER_PM = 'pm2_other_pm';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function call(
  method: 'GET' | 'POST' | 'DELETE',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(
  username: string,
  roleId: number,
  orgUnitId?: number,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  if (orgUnitId !== undefined) {
    await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
      orgUnitId,
      id,
    ]);
  }
  return id;
}

let taskSeq = 0;

async function insertTask(
  projectId: number,
  ownerId: number,
  fixedPoints: number,
  status: string,
  progress: number,
  startDate: string,
): Promise<number> {
  taskSeq += 1;
  const taskNo = `TASK-M-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, $7, '2025-01-10', 1.0, $8, '[]'::jsonb, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      ownerId,
      projectId,
      fixedPoints,
      status,
      startDate,
      progress,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  await insertUser(BOSS, bossRole);
  managerId = await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole, group1Id);
  eAId = await insertUser(EA, engineerRole, group1Id);
  eBId = await insertUser(EB, engineerRole, group1Id);
  eCId = await insertUser(EC, engineerRole, group2Id);
  eDId = await insertUser(ED, engineerRole, group2Id);
  eEId = await insertUser(EE, engineerRole, group2Id);
  salesId = await insertUser(SALES, salesRole);
  otherPmId = await insertUser(OTHER_PM, engineerRole, group2Id);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const p1Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-101', '项目成员管理测试P1', 'P1', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p1Id = p1Result.rows[0]!.id;

  const p2Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-102', '项目成员管理测试P2', 'P2', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [otherPmId],
  );
  p2Id = p2Result.rows[0]!.id;

  const p3Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-103', '项目成员管理测试P3', 'P3', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p3Id = p3Result.rows[0]!.id;

  const p4Result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-104', '项目成员管理测试P4', 'P4', 'M', 'P2', 'completed', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  p4Id = p4Result.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );
  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'observer')`,
    [p1Id, eCId],
  );

  await insertTask(p1Id, eBId, 20, 'active', 50, '2025-01-01');
  await insertTask(p1Id, eCId, 15, 'accepted', 0, '2025-01-02');
  await insertTask(p1Id, eAId, 5, 'cancelled', 0, '2025-01-03');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects members', () => {
  it('member-options 不含 sales、含 eA', async () => {
    const res = await call(
      'GET',
      '/api/projects/member-options',
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number; display_name: string }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).not.toContain(salesId);
    expect(ids).toContain(eAId);
  });

  it('options：eA 是 P1 的 PM 时含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).toContain(p1Id);
  });

  it('options：eC 为 observer 时不含 P1', async () => {
    const res = await call('GET', '/api/projects/options', eCId, EC);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p1Id);
  });

  it('options：paused 项目不含', async () => {
    const res = await call('GET', '/api/projects/options', eAId, EA);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    expect(body.items.map((item) => item.id)).not.toContain(p3Id);
  });

  it('options：manager 含全部 active', async () => {
    const res = await call('GET', '/api/projects/options', managerId, MANAGER);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ id: number }> }>();
    const ids = body.items.map((item) => item.id);
    expect(ids).toContain(p1Id);
    expect(ids).toContain(p2Id);
  });

  it('PM eA 加 eE → 201', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(201);
    const body = res.json<{ members: Array<{ user_id: number }> }>();
    expect(body.members.map((member) => member.user_id)).toContain(eEId);
  });

  it('重复加 → 409', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(409);
    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
  });

  it('加 sales → 400', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eAId,
      EA,
      { user_id: salesId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(400);
    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
  });

  it('eB（普通成员）加人 → 403', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eBId,
      EB,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD（非成员）加人 → 404', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p1Id}/members`,
      eDId,
      ED,
      { user_id: eCId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('删除 PM → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eAId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除有 active 任务的成员 → 422', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eBId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('删除只有 accepted 任务的成员 → 204', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eCId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(204);
  });

  it('删除非成员 → 404', async () => {
    const res = await call(
      'DELETE',
      `/api/projects/${p1Id}/members/${eDId}`,
      eAId,
      EA,
    );
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：成员看到 fixed_points 数字', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eBId, EB);
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(typeof first.fixed_points).toBe('number');
  });

  it('tasks：组长（只读）看到 null', async () => {
    const res = await call(
      'GET',
      `/api/projects/${p1Id}/tasks`,
      groupLeaderId,
      GROUP_LEADER,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<{ fixed_points: number | null }> }>();
    const first = body.items[0];
    if (!first) {
      throw new Error('任务列表不应为空');
    }
    expect(first.fixed_points).toBeNull();
  });

  it('tasks：eD → 404', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, eDId, ED);
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('tasks：sales → 403', async () => {
    const res = await call('GET', `/api/projects/${p1Id}/tasks`, salesId, SALES);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('completed 项目加成员 → 422', async () => {
    const res = await call(
      'POST',
      `/api/projects/${p4Id}/members`,
      eAId,
      EA,
      { user_id: eEId, member_role: 'member' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });
});


~~~

### apps/api/test/helpers/test-app.ts
~~~
import { randomBytes } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pg from 'pg';
import { createApp } from '../../src/main';

type InjectOptions = Exclude<Parameters<NestFastifyApplication['inject']>[0], string | undefined>;

/** 测试注入响应：仅约束 fixture 中需要使用的字段。 */
export interface TestInjectionResponse {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  json<T>(): T;
}

/** 测试仅需要 Fastify inject 能力，这里定义最小接口。 */
interface FastifyInjector {
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
}

function isFastifyInjector(value: unknown): value is FastifyInjector {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { inject?: unknown };
  return typeof candidate.inject === 'function';
}

/** 测试应用句柄：Nest 应用、Fastify inject 便捷方法和 close。 */
export interface TestApp {
  app: NestFastifyApplication;
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
  close: () => Promise<void>;
}

const TEST_ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'NODE_ENV'] as const;
type TestEnvKey = (typeof TEST_ENV_KEYS)[number];

interface EnvSnapshot {
  key: TestEnvKey;
  value: string | undefined;
}

function captureEnv(): EnvSnapshot[] {
  return TEST_ENV_KEYS.map((key) => ({ key, value: process.env[key] }));
}

function restoreEnv(snapshots: EnvSnapshot[]): void {
  for (const { key, value } of snapshots) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

/**
 * 创建测试用 Nest 应用实例。
 * 设置测试所需环境变量（随机假密钥，避免硬编码），返回可注入请求的 app。
 * close() 会恢复原环境变量，避免测试间相互污染。
 */
export async function createTestApp(options: {
  databaseUrl: string;
  /** 默认把库标记为已初始化，让初始化门禁放行业务接口；测门禁本身时传 false。 */
  initialized?: boolean;
}): Promise<TestApp> {
  const envSnapshots = captureEnv();

  process.env.DATABASE_URL = options.databaseUrl;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'test';

  if (options.initialized !== false) {
    const pool = new pg.Pool({ connectionString: options.databaseUrl });
    try {
      await pool.query(
        `INSERT INTO system_setting (key, value)
         VALUES ('init.completed', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [JSON.stringify({ initialized: true, version: 'baseline', appliedAt: new Date(0).toISOString() })],
      );
    } finally {
      await pool.end();
    }
  }

  let app: NestFastifyApplication;
  try {
    app = await createApp();
  } catch (error) {
    restoreEnv(envSnapshots);
    throw error;
  }

  try {
    const fastify: unknown = app.getHttpAdapter().getInstance();
    if (!isFastifyInjector(fastify)) {
      throw new Error('Fastify 实例不支持 inject，无法创建测试应用');
    }

    return {
      app,
      inject: (injectOptions) => fastify.inject(injectOptions),
      close: async () => {
        try {
          await app.close();
        } finally {
          restoreEnv(envSnapshots);
        }
      },
    };
  } catch (error) {
    await app.close().catch(() => undefined);
    restoreEnv(envSnapshots);
    throw error;
  }
}

~~~

### apps/web/src/api/client.ts
~~~
const BASE_URL = '/api';

/** 本地中文兜底文案：错误体不可解析或缺少 message 时使用。 */
const FALLBACK_MESSAGES_ZH: Record<string, string> = {
  INTERNAL_ERROR: '服务器内部错误，请稍后重试',
  VALIDATION_FAILED: '请求参数校验失败',
  AUTH_UNAUTHENTICATED: '未登录或登录已过期',
  AUTH_INVALID_CREDENTIALS: '账号或密码错误',
  AUTH_LOCKED: '账号已被锁定',
  PERM_FORBIDDEN: '没有操作权限',
  NOT_FOUND: '资源不存在',
  CONFLICT_DUPLICATE: '数据重复',
  CONFLICT_VERSION: '数据已被修改，请刷新后重试',
  RATE_LIMITED: '操作过于频繁，请稍后再试',
};

const DEFAULT_MESSAGE_ZH = '请求失败，请稍后重试';

/** 统一错误体结构（后端 ADR-0006）。 */
interface ApiErrorBody {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  requestId?: unknown;
}

/** 统一 API 错误，携带后端错误码与请求 ID。 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;

  constructor(params: {
    code: string;
    message: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

/** 401 时的默认处理：跳转登录页。 */
function defaultOnUnauthorized(): void {
  window.location.assign('/login');
}

let onUnauthorized: () => void = defaultOnUnauthorized;

/** 替换 401 处理回调（测试用）。 */
export function setOnUnauthorized(handler: () => void): void {
  onUnauthorized = handler;
}

/** 恢复默认 401 处理回调。 */
export function resetOnUnauthorized(): void {
  onUnauthorized = defaultOnUnauthorized;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`;
  if (!query) {
    return url;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 从本地中文文案表取兜底文案。 */
function fallbackMessage(code: string): string {
  return FALLBACK_MESSAGES_ZH[code] ?? DEFAULT_MESSAGE_ZH;
}

async function parseErrorBody(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    const parsed: unknown = await response.json();
    if (isRecord(parsed)) {
      body = parsed;
    }
  } catch {
    body = undefined;
  }

  const code = pickString(body?.code) ?? 'INTERNAL_ERROR';
  const message = pickString(body?.message) ?? fallbackMessage(code);
  const requestId = pickString(body?.requestId);
  const details = isRecord(body?.details) ? body.details : undefined;

  return new ApiError({
    code,
    message,
    status: response.status,
    details,
    requestId,
  });
}

/** 唯一 HTTP 出口：所有请求经此发起。 */
export async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const init: RequestInit = {
    method,
    credentials: 'include',
    headers,
  };

  if (method !== 'GET') {
    headers['X-Requested-With'] = 'rdw';
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
  }

  if (options.signal) {
    init.signal = options.signal;
  }

  const response = await fetch(buildUrl(path, options.query), init);

  if (response.status === 401) {
    // 先触发登录跳转回调，再抛出错误，避免跳转后继续执行后续逻辑。
    onUnauthorized();
    throw await parseErrorBody(response);
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json();
  return data as T;
}

export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export async function postForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'rdw' },
    body: formData,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw await parseErrorBody(response);
  }
  if (!response.ok) {
    throw await parseErrorBody(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const data: unknown = await response.json();
  return data as T;
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}

~~~

### apps/web/src/api/projects.ts
~~~
import { get, patch, post, del, put } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}

export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export interface ProjectOption {
  id: number;
  code: string;
  name: string;
}

function normalizeProjectOption(row: Record<string, unknown>): ProjectOption {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
  };
}

export async function listProjectOptions(): Promise<ProjectOption[]> {
  const response = await get<{ items: unknown }>('/projects/options');
  return asRecordList(response.items).map(normalizeProjectOption);
}

~~~

### apps/web/src/components/tasks/FileUploader.vue
~~~
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import { ApiError, postForm } from '../../api/client';

export interface Attachment {
  id: number;
  originalName: string;
  size: number;
  mime: string;
}

const props = withDefaults(
  defineProps<{
    taskId: string;
    accept?: string;
    maxSize?: number;
  }>(),
  {
    accept:
      '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.7z,.mp4,.avi,.mov',
    maxSize: 20 * 1024 * 1024,
  },
);

const emit = defineEmits<{
  uploaded: [attachment: Attachment];
}>();

const files = ref<File[]>([]);
const error = ref('');
const uploading = ref(false);

const acceptExtensions = computed(() =>
  props.accept
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.startsWith('.')),
);

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index).toLowerCase() : '';
}

function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function onSelect(event: Event): void {
  error.value = '';
  const input = event.target as HTMLInputElement;
  const selected = Array.from(input.files ?? []);
  const valid: File[] = [];
  for (const file of selected) {
    if (
      acceptExtensions.value.length > 0 &&
      !acceptExtensions.value.includes(extensionOf(file.name))
    ) {
      error.value = '文件类型不支持';
      continue;
    }
    if (file.size > props.maxSize) {
      error.value = '文件大小超过限制';
      continue;
    }
    valid.push(file);
  }
  files.value = valid;
  input.value = '';
}

async function upload(): Promise<void> {
  if (files.value.length === 0 || uploading.value) return;
  uploading.value = true;
  error.value = '';
  try {
    for (const file of files.value) {
      const formData = new FormData();
      formData.append('owner_type', 'task');
      formData.append('owner_id', props.taskId);
      formData.append('file', file);
      const record = await postForm<{
        id: number;
        original_name: string;
        size: number;
        mime: string;
      }>('/files/upload', formData);
      emit('uploaded', {
        id: record.id,
        originalName: record.original_name,
        size: record.size,
        mime: record.mime,
      });
    }
    files.value = [];
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : '上传失败，请稍后重试';
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <section class="file-uploader">
    <header class="file-uploader-head">
      <h2>附件</h2>
      <span class="file-uploader-limit">单文件上限 {{ formatSize(maxSize) }}</span>
    </header>

    <input
      type="file"
      multiple
      :accept="accept"
      class="file-input"
      data-testid="file-input"
      @change="onSelect"
    />

    <p v-if="error" class="file-error" role="alert">{{ error }}</p>

    <ul v-if="files.length > 0" class="file-list">
      <li v-for="file in files" :key="file.name">
        <span class="file-name">{{ file.name }}</span>
        <span class="file-size">{{ formatSize(file.size) }}</span>
      </li>
    </ul>

    <div class="file-actions">
      <BaseButton
        type="button"
        variant="primary"
        size="sm"
        :disabled="files.length === 0 || uploading"
        :loading="uploading"
        @click="upload"
      >
        上传
      </BaseButton>
    </div>
  </section>
</template>

<style scoped>
.file-uploader {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.file-uploader-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.file-uploader-head h2 {
  font-size: 12px;
  font-weight: 600;
}

.file-uploader-limit {
  font-size: 10px;
  color: var(--muted);
}

.file-input {
  font-size: 11px;
  color: var(--muted);
}

.file-error {
  padding: 6px 9px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-sm);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 10.5px;
}

.file-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.file-list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface-2);
  font-size: 10.5px;
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  color: var(--muted);
  flex-shrink: 0;
}

.file-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

~~~

### apps/web/src/components/acceptance/acceptanceApi.ts
~~~
import { get, post } from '../../api/client';

export interface AcceptanceAttachment {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  downloadUrl: string;
}

export interface AcceptanceQueueItem {
  taskId: string;
  taskNo: string;
  title: string;
  ownerId: string;
  ownerName: string;
  category: string;
  workTypeCode: string;
  submittedAt: string | null;
  evidenceText: string;
  evidenceVersion: number;
  attachments: AcceptanceAttachment[];
  isSelfReview: boolean;
  sampled: boolean;
  dueAt: string;
}

interface QueueApiRow {
  task_id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  category: string;
  work_type_code: string;
  submitted_at: string | null;
  evidence_summary: string | null;
  is_sampled: boolean;
  due_date: string;
}

export async function getQueue(params: {
  page?: number;
  pageSize?: number;
  status?: string;
}): Promise<{
  items: AcceptanceQueueItem[];
  page: number;
  pageSize: number;
  total: number;
}> {
  const response = await get<{
    items: QueueApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/acceptance/queue', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      status: params.status ?? 'pending',
    },
  });
  return {
    items: (response.items ?? []).map((row) => ({
      taskId: String(row.task_id),
      taskNo: row.task_no,
      title: row.title,
      ownerId: String(row.owner_id),
      ownerName: row.owner_name,
      category: row.category,
      workTypeCode: row.work_type_code,
      submittedAt: row.submitted_at,
      evidenceText: row.evidence_summary ?? '',
      evidenceVersion: 0,
      attachments: [],
      isSelfReview: false,
      sampled: row.is_sampled,
      dueAt: row.due_date,
    })),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function batchPass(taskIds: string[]): Promise<{
  accepted: number;
  excludedSelf: number;
  excludedSelfTaskIds: string[];
}> {
  const response = await post<{ processed: number; excluded: number }>(
    '/acceptance/batch-accept',
    { body: { taskIds } },
  );
  return {
    accepted: response.processed,
    excludedSelf: response.excluded,
    excludedSelfTaskIds: [],
  };
}

export function passTask(taskId: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/accept`, {
    body: {},
  });
}

export function rejectTask(taskId: string, reason: string): Promise<unknown> {
  return post<unknown>(`/acceptance/${encodeURIComponent(taskId)}/reject`, {
    body: { reason },
  });
}

interface EvidenceApiRow {
  id: number;
  version: number;
  text: string;
  attachment_ids: string[];
}

export async function getEvidence(taskId: string): Promise<{
  text: string;
  version: number;
  attachments: AcceptanceAttachment[];
}> {
  const response = await get<{ items: EvidenceApiRow[] }>(
    `/tasks/${encodeURIComponent(taskId)}/evidence`,
  );
  const latest = response.items?.[0];
  return {
    text: latest?.text ?? '',
    version: latest?.version ?? 0,
    attachments: (latest?.attachment_ids ?? []).map((id) => ({
      id,
      originalName: `附件 ${id}`,
      mime: '',
      size: 0,
      downloadUrl: `/api/files/${encodeURIComponent(id)}/download`,
    })),
  };
}

export function downloadAttachment(attachmentId: string): void {
  window.open(`/api/files/${encodeURIComponent(attachmentId)}/download`, '_blank');
}

~~~

### apps/web/src/utils/confirm.ts
~~~
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(
  message: string,
  options: ConfirmOptions | undefined,
  danger: boolean,
): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };

  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}

~~~

### apps/web/src/views/projects/ProjectDetailView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import dayjs from 'dayjs';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<'overview' | 'tasks' | 'members' | 'gantt'>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));
const todayForGantt = dayjs().format('YYYY-MM-DD');

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (tab === 'tasks' || tab === 'members' || tab === 'gantt') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-form-full {
  width: 100%;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>


~~~

### apps/web/AGENTS.md
~~~
# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。

## 1. 基本约定
- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。

## 2. UI 方针（照搬原型）
- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
- 每个页面实现五态：加载、空、错误、无权限、提交中。
- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。

## 3. 权限与路由
- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。

## 4. 表单与交互规则（来自手册）
- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。

## 5. 测试
- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。

## 6. 目录
`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。

~~~

### /workspace/projects/rd-diag/prj/t10fe_style.md
~~~
【T-10 前端公共约定（所有项目/甘特前端任务共用，口径不得改）】
背景：T-9 已把 pure-admin-thin 模板（Vue3 + Element Plus，全量注册）合入 apps/web（main=6e1d819）。项目页和甘特图按模板现有页面的布局和样式写，不沿用旧页面（AppShell、PageHeader、手写 base/form 组件都已不存在或不该用）。旧规格 PRJ-05B/05C/05D/06A/06B/07 中凡提到 AppShell.vue、menu.ts、PageHeader、按需 import Element Plus 样式的内容一律作废。
1. 外壳：页面渲染在模板布局 apps/web/src/layout（窄侧栏）内，页面本身不做外壳。路由加在 apps/web/src/router/modules/rdw.ts 现有分组里，写法照该文件现有条目（meta.roles 填权限码，如 ["project.view"]；meta.title 中文；详情页 showLink: false 之类照现有 /tasks/:id 写法）。
2. 风格：与 SupportDetailView.vue、TaskDetailView.vue、TeamPlanView.vue 一致——中性灰底、白卡片 plane-card + 1px 细边框、圆角、无阴影、主色靛蓝（--accent）；列表行紧凑，状态用「小圆点/el-tag + 中文」。颜色、间距只用 CSS 变量，不写硬编码色值。
3. 按钮：每个区域只有一个主按钮（type="primary"）；次要操作放 el-dropdown「更多」菜单（写法照 TaskDetailView.vue 第 546–552 行：trigger="click"，按钮 size="small" :icon="MoreFilled" 文案「更多」）；危险操作红色并二次确认。当前角色/状态无权限的按钮用 v-if 隐藏。
4. 详情页：左正文 + 右侧「属性」面板（照 SupportDetailView.vue 的 .support-detail-grid / .support-detail-main / aside.support-detail-aside，右侧卡片标题「属性」，用 dl.property-list 列属性）。
5. 确认弹窗：统一用 apps/web/src/utils/confirm.ts 的 confirmDanger / confirmAction；需要填内容的用 el-dialog + el-form。禁止 window.prompt / window.confirm / window.alert / ElMessageBox.prompt。
6. 接口：所有 HTTP 只经 apps/web/src/api/*.ts（client.ts 的 get/post/patch/put/del）。后端字段 snake_case，前端项目模块 api/projects.ts 直接用 snake_case 字段名，数字字段 Number() 归一化。
7. 销售没有 project.view，菜单不显示项目，直接访问 /projects 进 403；销售任何页面不出现个人分数。
8. 测试：vitest + @vue/test-utils + jsdom，mount 时 global.plugins 加 ElementPlus；el-dialog 会 teleport 到 body，用 attachTo: document.body 并从 document.body 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。
9. 甘特图：frappe-gantt 固定 1.4.0；范围只做 FS 前置、插入延期（lag_days）和手动拖动；不做关键路径、不做资源平衡。
10. 不要用 any / @ts-ignore / v-html。

每份规格必须包含：1 目标与范围；2 要改/新建的文件清单和每个文件的改法；3 现有代码原文摘录（现有接口、函数签名、表格/卡片/按钮/更多菜单/右侧属性面板的模板写法，从参考资料**原样复制**并标明出处文件与行号）；4 接口与数据（路径、方法、请求/响应 JSON 示例、错误码+HTTP 状态+中文文案；前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS，按 project.view/create/edit/delete 及 detail.can_manage）；7 必须写的测试（describe/it 名称 + mock + 断言）；8 明确不许动的地方；9 DoD。

~~~