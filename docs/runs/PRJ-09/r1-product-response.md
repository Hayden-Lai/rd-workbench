# PRJ-09 第 1 轮 product 原始回复（2026-12-16 04:56:06 北京时间）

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

### PRJ-09A 后端

| 文件 | 操作 | 改法 |
|---|---|---|
| `apps/api/src/modules/files/file-validation.ts` | **新建** | 从 `files.service.ts` 抽出共享校验纯函数：`ALLOWED_MIMES`、`NORMAL_FILE_MAX`、`VIDEO_FILE_MAX`、`assertAllowedMime`、`assertSizeAllowed`、`assertMagic`、`sanitizeFilename`、`extensionFrom`、`buildStoredRelativeName`、`resolveStoredPath`。`files.service.ts` 改为从这里导入，对外行为不变。 |
| `apps/api/src/modules/files/files.service.ts` | **修改** | 删除被抽走的私有常量/函数，改为从 `file-validation.ts` 导入。`upload`/`download` 方法签名与行为不变。 |
| `apps/api/src/modules/projects/projects.controller.ts` | **修改** | 新增 4 个路由：`GET :id/attachments`、`POST :id/attachments`、`GET :id/attachments/:attachmentId/download`、`DELETE :id/attachments/:attachmentId`。 |
| `apps/api/src/modules/projects/projects.service.ts` | **修改** | 新增 4 个方法：`listAttachments`、`uploadAttachment`、`downloadAttachment`、`deleteAttachment`。 |
| `apps/api/src/modules/projects/projects.repository.ts` | **修改** | 新增附件相关 SQL 常量与方法：`listProjectAttachments`、`findProjectAttachment`、`insertProjectAttachment`、`deleteProjectAttachment`。 |
| `apps/api/src/modules/projects/projects.module.ts` | **修改** | 导入 `FilesModule`，注入 `UPLOAD_DIR`。 |
| `apps/api/src/modules/projects/projects.dto.ts` | **修改** | 追加 `ProjectAttachmentPathParamsSchema`（含 `id` 和 `attachmentId`），不改已有 schema。 |
| `docs/api/paths/projects.yaml` | **修改** | 追加 4 个路径定义（若该文件存在且被契约检查）。禁止 `$ref` 指向 `'#/paths/...'`。 |

> 说明：`file-validation.ts` 中的 `resolveStoredPath` 需要 `UPLOAD_DIR`。为保持纯函数简单，`resolveStoredPath(uploadDir, storedName)` 改为接收 `uploadDir` 参数；`assertFileReadable` 保留在 files.service.ts 中（它依赖 Logger 实例），项目附件服务里复制同样的逻辑（约 8 行）。

### PRJ-09B 前端

| 文件 | 操作 | 改法 |
|---|---|---|
| `apps/web/src/api/projects.ts` | **修改** | 新增附件相关类型与函数：`ProjectAttachment`、`listProjectAttachments`、`uploadProjectAttachment`、`deleteProjectAttachment`、`downloadProjectAttachment`。 |
| `apps/web/src/views/projects/ProjectAttachments.vue` | **新建** | 附件列表组件：el-table 展示，上传按钮（can_upload 时显示），删除按钮（can_upload 时显示），空状态「暂无附件」。 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | **修改** | `activeTab` 类型加 `'attachments'`；`initTabFromQuery` 和 `handleTabChange` 加 `attachments` 分支；el-tabs 末尾追加 `<el-tab-pane label="附件" name="attachments">`。 |
| `apps/web/src/views/projects/ProjectAttachments.spec.ts` | **新建** | 附件组件测试（与现有项目组件测试放在同一目录，**不要**放 `__tests__/` 子目录）。 |
| `apps/web/src/views/projects/ProjectDetailView.spec.ts` | **修改** | 只追加页签用例，已有用例不改。 |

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

**multipart 可用性确认**：`FilesModule` 在 `onModuleInit` 中向 Fastify 实例注册 `@fastify/multipart` 插件。只要 `FilesModule` 被导入到应用模块图中（当前已在 `AppModule` 中），插件就会注册到全局 Fastify 实例，因此 `ProjectsController` 中的 `request.parts()` 可用。**ProjectsModule 不需要额外注册 multipart**，只需确保 `FilesModule` 已被应用加载（现状已满足）。如果 `parts()` 不可用（例如测试环境未加载 FilesModule），则 ProjectsModule 的测试模块必须显式导入 FilesModule。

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
│ │ 下载（链接按钮）  删除（can_upload 时显示）  │ │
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
| 经理许国栋（有 project.edit，项目 active/paused） | ✅ | ✅ | ✅ | ✅ | can_manage=true |
| 经理许国栋（有 project.edit，项目 completed/cancelled） | ✅ | ✅ | ❌ 422 | ❌ 422 | can_manage=true 但状态校验拦截 |
| BOSS 张三（有 project.edit，项目 active/paused） | ✅ | ✅ | ✅ | ✅ | can_manage=true |
| BOSS 张三（有 project.edit，项目 completed/cancelled） | ✅ | ✅ | ❌ 422 | ❌ 422 | can_manage=true 但状态校验拦截 |
| 本项目 PM（工程师当 PM，项目 active/paused） | ✅ | ✅ | ✅ | ✅ | pmId===userId → can_manage=true |
| 本项目 PM（工程师当 PM，项目 completed/cancelled） | ✅ | ✅ | ❌ 422 | ❌ 422 | can_manage=true 但状态校验拦截 |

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

### PRJ-09B 前端测试（`apps/web/src/views/projects/ProjectAttachments.spec.ts` 新建）

参考 T-10 约定：`mount` 时 `global.plugins` 加 ElementPlus；el-dialog 用 `attachTo: document.body`；不得 stub Teleport。

**mock**：`vi.mock('../../api/projects')`，mock `listProjectAttachments`、`uploadProjectAttachment`、`deleteProjectAttachment`、`downloadProjectAttachment`。

| describe/it 名称 | 前置数据 | 断言 |
|---|---|---|
| `describe('ProjectAttachments')` → `it('渲染附件列表')` | listProjectAttachments resolve `{ items: [2条], can_upload: false }` | 表格显示 2 行；文件名、大小、上传人、上传时间正确 |
| `it('空列表显示暂无附件')` | resolve `{ items: [], can_upload: false }` | 显示 el-empty「暂无附件」 |
| `it('can_upload=true 显示上传按钮')` | resolve `{ items: [], can_upload: true }` | 存在「上传附件」按钮 |
| `it('can_upload=false 不显示上传按钮')` | resolve `{ items: [], can_upload: false }` | 不存在「上传附件」按钮 |
| `it('can_upload=true 显示删除按钮')` | resolve `{ items: [1条], can_upload: true }` | 操作列有「删除」 |
| `it('can_upload=false 不显示删除按钮')` | resolve `{ items: [1条], can_upload: false }` | 操作列无「删除」 |
| `it('点击下载调用 downloadProjectAttachment')` | resolve 1 条 | 点击「下载」后 mock 被调用，参数正确 |
| `it('点击删除确认后调用 deleteProjectAttachment 并刷新')` | confirmDanger mock resolve true；deleteProjectAttachment resolve | 点击「删除」→ 确认 → mock 被调用 → listProjectAttachments 被再次调用 |
| `it('点击删除取消后不调用')` | confirmDanger mock resolve false | 点击「删除」→ 取消 → deleteProjectAttachment 未被调用 |
| `it('上传成功后刷新列表')` | uploadProjectAttachment resolve；触发 file input change | 上传后 listProjectAttachments 被再次调用 |
| `it('上传失败显示错误消息')` | uploadProjectAttachment reject ApiError('文件类型不允许') | ElMessage.error 被调用 |

### PRJ-09B 前端测试（`apps/web/src/views/projects/ProjectDetailView.spec.ts` 修改）

只追加以下用例，已有用例不改：

| describe/it 名称 | 前置数据 | 断言 |
|---|---|---|
| `describe('ProjectDetailView attachments tab')` → `it('?tab=attachments 直达附件页签')` | route query tab=attachments；getProject resolve | activeTab 为 attachments；渲染 ProjectAttachments 组件 |
| `it('点击附件页签更新 URL query')` | getProject resolve | 点击「附件」页签后 router.replace 被调用，query.tab='attachments' |

---

## 8 明确不准动的地方

- **不新增数据库迁移**。`attachment` 表结构不变。
- **不修改** `apps/api/src/modules/files/files.controller.ts` 的路由和对外行为。
- **不修改** `apps/api/src/modules/files/files.dto.ts`。
- **不修改** `apps/api/src/modules/files/files.repository.ts`。
- **不修改** `apps/api/src/modules/projects/project-access.ts`。
- **不修改** `apps/api/src/modules/projects/projects.dto.ts` 中已有 schema（只追加新 schema）。
- **不修改** `apps/web/src/components/tasks/FileUploader.vue`。
- **不修改** `apps/web/src/utils/confirm.ts`。
- **不修改** `apps/web/src/api/client.ts`。
- **不修改** 甘特图组件 `ProjectGantt.vue` 及其重复的标题和属性面板。
- **不修改** 项目详情页右侧属性面板（`aside.project-detail-aside`）。
- **不删除** 任何已有测试用例。
- **不修改** `apps/api/migrations/` 下任何已有文件。
- **不修改** `apps/api/test/files.spec.ts` 中任何已有用例。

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
11. `docs/api/paths/projects.yaml`（若存在）追加 4 个路径定义，禁止 `$ref` 指向 `'#/paths/...'`。

### PRJ-09B 前端 DoD

1. `pnpm --filter @rdw/web lint` 通过。
2. `pnpm --filter @rdw/web typecheck` 通过。
3. `pnpm --filter @rdw/web test` 通过，且新增 ProjectAttachments.spec.ts 所有用例通过，ProjectDetailView.spec.ts 追加用例通过。
4. 项目详情页 el-tabs 末尾有「附件」页签（tab 值 `attachments`），`?tab=attachments` 可直达，切换页签更新 URL query。
5. 附件列表用 el-table 展示文件名、大小（人类可读）、上传人、上传时间、操作列。
6. `can_upload=true` 时显示「上传附件」主按钮，上传中禁用；`can_upload=false` 不显示。
7. 删除按钮与上传按钮一样，只在 `can_upload=true` 时显示。
8. 删除用 `confirmDanger` 二次确认，危险操作红色。
9. 错误用后端 message 提示（`ElMessage.error`）。
10. 空列表显示「暂无附件」。
11. 下载经 api 层封装（`downloadProjectAttachment`），不直接写 `window.open` 在组件里。
12. 所有 HTTP 请求只经 `apps/web/src/api/*.ts`。
13. 不使用 `any`、`@ts-ignore`、`v-html`、`window.confirm/prompt/alert`。