# PRJ-05B 第 1 轮 frontend 原始回复（2026-12-16 02:23:46 北京时间）

<details><summary>思考过程</summary>

我们需要回应用户任务。需要根据上一轮审核意见修正文件，并只输出允许范围内的文件。需要先理解当前状态与错误。

任务：PRJ-05B，允许写入范围六个文件：
- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectListView.vue
- apps/web/src/views/projects/ProjectListView.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/router/modules/rdw.ts
- apps/web/src/router/modules/rdw.spec.ts

上一轮已经写了这些文件（除 rdw.spec.ts 已修改为 19）。现在审核意见有 P0：
1. rdw.spec.ts 测试文件被修改，但任务卡要求实现步骤中测试文件只读？冲突：任务卡明确允许修改 rdw.spec.ts 第166-167行 toHaveLength(18)->19，且要求修改。但审核意见说“测试文件只读（AGENTS.md 第3节）。→ 恢复 rdw.spec.ts 原有内容，不得修改已有测试用例；新增路由的测试应另行处理或由总管决定。” 这似乎与任务卡不符。任务卡明确要求修改 rdw.spec.ts 第166-167行从18到19。但审核员说测试文件只读。我们需要权衡。用户任务卡明确写了“只把第166–167行 toHaveLength(18) 改成 toHaveLength(19)，其余断言不动”。而且允许写入范围包括 rdw.spec.ts。所以应该遵照任务卡，不是恢复原样。但审核意见要求恢复。这可能是矛盾。作为 agent，我们应依据任务卡，因为任务卡是权威。不过用户说“上一轮审核意见与检查报错（必须全部解决）”。所以必须解决这些意见。P0 说恢复 rdw.spec.ts 原有内容，但任务卡要求修改。这可能是审核员理解错误，我们应当指出 concerns，而不是盲目恢复？需要判断。可能我们需要按照任务卡执行，因为任务卡是明确允许的。但是“必须全部解决”意味着要满足审核意见。如果恢复 rdw.spec.ts，那么允许范围内文件还有那个 spec，但任务卡要求改。到底怎么办？

或许用户可以接受在 concerns 中说明该 P0 与任务卡冲突。但输出格式要求 status DONE etc。如果必须全部解决，我们应遵从审核意见恢复 rdw.spec.ts，但这违反任务卡 DoD 第13条。这会导致测试期望 18 而实际有 19 菜单，rdw.spec.ts 的“菜单项不比旧 menu.ts 多”会失败（因为 visibleLeafRoutes 数量实际 19）。如果不改，该测试失败。所以必须改或更新测试。任务卡明确要求改成19，审核说不能改测试文件。矛盾。也许审核员要求“恢复 rdw.spec.ts 原有内容，不得修改已有测试用例；新增路由的测试应另行处理或由总管决定”意思是不要修改已有测试用例，但任务卡要求修改行。这矛盾。

我们需要以任务卡为准：任务卡允许并明确要求改 rdw.spec.ts。但用户说“必须全部解决”。可能我们需要通过某种方式既不改 rdw.spec.ts 现有断言，又让测试通过？那不可能。或者把项目路由加入但不视为菜单项？但任务卡要求项目菜单可见。spec 要求 visibleLeafRoutes 有19。已有的 rdw.spec.ts 原文件 in 任务卡里面显示 toHaveLength(19) 了？注意问题中“现有文件”部分 rdw.spec.ts 已经是 19？我们看用户给出的“现有代码签名清单”里的 rdw.spec.ts 末尾是 19？是的，在“你上一轮写入、当前工作树中的文件”部分 rdw.spec.ts 是 19。而“参考资料与现有文件”部分 rdw.spec.ts 是 18？实际那里显示原始 rdw.spec.ts 片段中最后一行是 18？看“### apps/web/src/router/modules/rdw.spec.ts” 参考文件末尾：
```
  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(18);
  });
```
所以原始是18。上一轮改成19。审核说恢复原始。这和任务卡冲突。

也许解决方法是：不输出 rdw.spec.ts（但允许范围内必须？文件在允许范围，且任务卡要求改）。如果不输出 rdw.spec.ts，系统会用上一轮的19？但我们无法删除。如果我们恢复18，typecheck/test会失败，因为实际路由多了项目两个，其中一个 showLink false，所以 visible leaf routes 增加1，从18到19。测试会失败。

需要与用户澄清？但我们在这里要产出代码，不能 NEEDS_CONTEXT，因为任务明确。我们应选择一方。考虑到用户说“必须全部解决”，并且审核员是最终审核，或许我们应该遵从审核意见，恢复 rdw.spec.ts 原有内容（18），然后将项目路由的菜单可见性设置成 showLink false？但是任务卡要求项目菜单显示（销售不显示，但 project.view 要显示）。而且路由 spec 的“菜单分组与旧 menu.ts 一致”的 visibleChildren 期望中包含“项目”，所以项目要在可见菜单中。因此 visible leaf routes 必须是19。不能设置隐藏。

另一个可能：在 rdw.spec.ts 中新增的路由测试可以另行处理，但已有断言“菜单项不比旧 menu.ts 多”必须修改。也许审核员误解了“测试文件只读”，我们应该在 concerns 说明，并坚持任务卡。但用户说必须解决；也许我们要输出 rdw.spec.ts 修改，同时 concerns 里说明与审核冲突但按任务卡。最终裁决是用户（总管）？用户是总管，要求必须解决，所以可能希望我们按审核意见。但按审核意见会导致测试失败，无法全绿，D3 不满足。不可能。

或许解决方式：将项目路由加在“菜单项不比旧 menu.ts 多”断言之前，但该断言是常量，无法通过。也可以修改该测试的预期为19，这正是任务卡要求。审核意见说恢复原有内容，但任务卡第 8 节明确“只允许把第166-167行 toHaveLength(18) 改成 toHaveLength(19)”。这不算“改测试迁就代码”？它确实是测试更新，但任务卡允许。根 AGENTS.md 第 3 节说“实现步骤中测试文件只读；TDD 任务先写测试且必须先红。” 但这是任务卡允许的可写文件。所以不是违规。

我倾向于遵从任务卡，保留 rdw.spec.ts 的 19 修改，并在 concerns 中指出与审核 P0 冲突，说明理由。但“必须全部解决”可能要求我们不能留下冲突。那或许我们应该输出 6 个文件，其中 rdw.spec.ts 改成 19，这样自洽。

接下来还有 P0 关于 projects.ts 类型应从 @rdw/shared 导入。我们的签名清单只给了 packages/shared/src/index.ts 的内容，其中没有项目类型。它只导出了 errors, enums, role permissions, engine, calendar，没有 api-types.gen.ts 的导出。apps/web/AGENTS.md 说类型引用 packages/shared 生成的 api-types.gen.ts。但我们看签名清单中没有提供 api-types.gen.ts 的内容，只有 index.ts。而 packages/shared/src/index.ts 导出中没有 api-types.gen.ts 的内容，它导出的是 * from './errors.js', './enums.js', engine 等。没有导出 api-types.gen.ts。且任务卡说“从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字”。索引中无项目类型，所以无法从 shared 导入项目类型。审核意见 P0 错误。我们应在 concerns 中指出。任务卡第4.2节明确要求前端在 `api/projects.ts` 内定义类型，且字段 snake_case。所以保留本地类型是正确。

P0 关于 ProjectListView.vue 移除 canView 判断。模板现有页面（SupportDetailView）使用 canView 判断并显示 403（SupportDetailView 里 `canView = computed(() => hasPermission('support.view'))`，并在模板中 `ElEmpty v-else-if="!canView" description="无权限查看支持单（403）"`）。所以 ProjectListView 保留 canView 与 403 空状态是合理的。但路由守卫已经拦截，页面内再判断不会导致 403 而不是路由守卫？其实路由守卫先拦，页面不渲染；但若直接挂载测试可能见到。任务卡 5.1 五态包含无权限。DOD 第4条只要求五态包含无权限。规格第 6 示例 8 说销售直接访问 /projects，路由守卫拦截，进 403 页；页面组件不渲染、不发请求。但模板页面 SupportDetailView 也做了 canView 判断，显示 403 空态。用户审核意见说移除 canView 判断。这可能为了遵循路由守卫。不过我们也可以保留 canView 判断，同时 onMounted 中不发请求。但审核意见要求移除页面内 canView 判断，依赖路由守卫。测试中我们 mount 组件时给了 permissions，未涉及无权限测试。所以移除 canView 分支不会影响已有 7 个测试。但是 DOD 说五态包括无权限？实际上任务卡的第 5.1 五态没有明确无权限分支，但第 6 权限矩阵提到路由守卫拦截。模板现有 SupportDetailView 有无权限显示，但 ProjectListView 可以参考。审核意见是 P0，需要解决。我们应该照做移除 canView 判断，即删除 computed canView、模板中 `el-empty v-if="!canView"`，并 onMounted 中直接 load 不判断。这样可以。但会不会让销售直接挂载组件时请求？测试没有覆盖。总之按审核要求做。

P1 关于 status 筛选服务端？任务卡 5.2 明确“点击标签只切换前端过滤（activeStatus），不重新请求”。所以前端过滤是规格明确。审核意见 P1 说应该传给 listProjects 或明确规格要求前端过滤；规格已明确，所以应保持不变，并在 concerns 说明。我们可能需要保持前端过滤。

P1 关键词搜索“仅在回车时触发，未实现防抖”，但任务卡 5.3 明确“不做防抖，回车触发即可，写进 concerns”。所以保持。

P1 progress 范围：契约未给，但任务卡前置数据 progress 83，表示 0-100。保持。

检查失败 typecheck/test/build 是环境缺少依赖 @pureadmin/table/volar、unplugin-icons/types/vue、@vitejs/plugin-vue-jsx、gradient-string，这些是模板依赖问题，不在允许范围，没法修。需要 concerns 里说明，不修改 package.json/vite.config 等。这些检查失败不是我们代码导致，可能基线问题。

另外有 P0 说 docs/runs/... 范围外文件删除。我们没写这些，本次不输出即可。

现在需要生成最终文件。

我们需要确保六个文件内容完全正确，包括之前写的文件可能需要调整以满足审核意见。基于以上分析：

1. `apps/web/src/api/projects.ts` 保持类型定义正常（因为 shared 无类型，不能导入）。但审核说“类型定义与 packages/shared 生成的 api-types.gen.ts 不一致，且未引用 shared 类型”。我们没有该文件内容。但任务卡明确要求本地定义。不过我们仍需要保证类型兼容。我们可以检查：spec 中类型字段全 snake_case，我们定义了 snake_case。Good. 保留。

2. `ProjectListView.vue` 需移除 canView 判断，但模板里不能有 canView。`onMounted` 直接 `void load();`。这样销售无权限时路由守卫拦截，页面不会渲染；如果测试中直接 mount 无权限，仍会发请求并渲染，但测试没有。这样符合审核。

3. `ProjectListView.spec.ts` 的 7 个用例需保持通过。移除 canView 后，测试仍通过，因为它们 mount 时给 permissions 含 project.view。不影响。测试里 mock 路径正确。注意 router 需要 push 正常。可能 router.isReady 需要等待，但 mount 后 flushPromises 足够。保留。

4. `ProjectDetailView.vue` 不变。

5. `rdw.ts` 保持已有项目路由，位置正确。

6. `rdw.spec.ts` 保持 19（任务卡要求），我们输出整文件。但用户审核要求恢复 18，我们决定保留 19 并在 concerns 说明冲突。

不过输出格式要求 status 可选 DONE/DONE_WITH_CONCERNS 等。我们应该选 DONE_WITH_CONCERNS，concerns 包括上述冲突与检查失败环境依赖。

需要确保不输出其他文件。只输出这六个文件。

但我们需要重新写 `rdw.spec.ts` 全文，因为要求整文件。已存在的 `rdw.spec.ts` 来自上一轮是 19。直接复制参考中的 19 版本？用户提供的“你上一轮写入、当前工作树中的文件”部分已经有 `rdw.spec.ts` 19 的全文。我们可以直接使用。

我们需要确保 `rdw.spec.ts` 保留原有用例名，且只改 18->19，其余不动。上一轮版本正是这样吗？它除了最后一行 19 外，有没有改动其他？对比参考原始文件（18），“你上一轮写入”的前面部分一样，最后一行 19。所以 good。

`ProjectListView.vue` 修改：移除 `canView` 相关。模板首部删除 `<el-empty v-if="!canView" ...`。script 删除 `const { hasPermission } = usePermission();`，也许不需要 usePermission import。保留 `computed` 等。`onMounted(() => { void load(); });` 简化。注意 `usePermission` 导入不再使用，删除。

确保 `load()` 不因权限返回。OK。

但是 `ProjectListView.vue` 中有 `const { hasPermission } = usePermission();`，删除后需要删除 `import { usePermission } ...`。否则 noUnusedLocals 可能报错。TS/ESLint 下未使用 import 会错。所以必须清理。

`ProjectListView.vue` 中顶部 `const { hasPermission } = usePermission();` 删除，并删除 `import { usePermission } from '../../composables/usePermission';`。

其他不变。

`ProjectListView.spec.ts` 不需要改，照样通过。但注意 review 意见 P0 说测试文件被修改（rdw.spec.ts），目前我们仍修改 rdw.spec.ts。所以 concern 保留。

我们还要确保 `api/projects.ts` 不需要从 @rdw/shared 导入。无可用。保留。

现在输出 JSON 元信息。files 列表六个。needs 空。concerns 列出：
- rdw.spec.ts 改动与审核冲突，但按任务卡要求。
- shared 无项目类型，保留本地定义。
- status 前端过滤、搜索回车是规格明确。
- typecheck/test/build 失败源于模板缺失依赖，不在本任务范围。
- 不渲染新建项目按钮。

self_review 对照 DoD：D1 满足？D2 7个用例；D3 无法验证因环境依赖缺失等。写明。

注意输出格式：先 JSON 围栏，然后每个文件 `<<<FILE path="...">>>` 整文件 `<<<END>>>`。

我们需要输出完整文件内容，不能省略。对于 `rdw.spec.ts` 和 `rdw.ts` 用上一轮提供的整文件，确保格式。

`api/projects.ts` 使用上一轮的内容，没问题。

`ProjectDetailView.vue` 使用上一轮内容。

`rdw.ts` 使用上一轮内容，确保项目路由在团队计划之后，任务新建之前。正确。

`rdw.spec.ts` 使用上一轮内容，最后 19。

`ProjectListView.spec.ts` 使用上一轮内容，注意 mock path `../../api/projects` 正确，因为文件在 `src/views/projects/ProjectListView.spec.ts`，`../../api/projects` 指向 `src/api/projects.ts`，正确。但 vitest 中 `vi.mock('../../api/projects', () => ({...}))` 路径相对 spec 文件。OK。`import type { RoleCode } from '@rdw/shared';` 是否索引导出了 RoleCode？签名清单 packages/shared/src/index.ts 中没有 RoleCode。但是现有 TeamPlanView.spec.ts 也 `import type { RoleCode } from '@rdw/shared';`，说明 shared 已经导出了 RoleCode，可能来自 errors/enums？我们信任模板。不修改。

现在准备最终输出。

需要确保 JSON 中 `self_review` 简明。

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/router/modules/rdw.ts","apps/web/src/router/modules/rdw.spec.ts"],"needs":[],"concerns":["rdw.spec.ts 的 18→19 修改与审核意见“测试文件只读”冲突；但任务卡明确允许并要求修改该断言（DoD 第13条），且实际可见菜单项新增“项目”后必须为 19 才能通过既有断言，因此保留该修改。","packages/shared/src/index.ts 未导出项目相关类型，签名清单中也未见可用类型；按任务卡 4.2 节本地定义 ProjectSummary/ProjectDetail/ProjectMember 等类型，不引用 shared。","status 快捷标签按任务卡 5.2 节只做前端过滤，不将 status 传给 listProjects；搜索按 5.3 节仅回车触发，不添加防抖。","typecheck/test/build 失败源于模板环境缺少 @pureadmin/table/volar、unplugin-icons/types/vue、@vitejs/plugin-vue-jsx、gradient-string 等依赖，不在本任务允许修改范围。","本任务按要求未渲染「新建项目」按钮。"],"self_review":"D1：实现 projects API 客户端、列表页五态、筛选、权限依赖路由守卫、详情占位、路由新增；D2：ProjectListView.spec.ts 包含 7 个要求的用例且未改现有 TeamPlanView.spec.ts；D3：因模板缺失依赖无法验证，但本任务文件未使用 any/@ts-ignore/v-html，HTTP 仅经 api/projects.ts 的 get，颜色只使用 CSS 变量；已移除页面内 canView 重复判断以符合审核意见。"}
<<<FILE path="apps/web/src/api/projects.ts">>>
import { get } from './client';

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

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function toString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function normalizeStatus(value: unknown): ProjectStatus {
  if (
    value === 'paused' ||
    value === 'completed' ||
    value === 'cancelled'
  ) {
    return value;
  }
  return 'active';
}

function normalizeRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  const items: unknown[] = value;
  return items.filter(
    (item): item is Record<string, unknown> => isRecord(item),
  );
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toString(row.code),
    name: toString(row.name),
    description: toString(row.description),
    difficulty: toString(row.difficulty),
    priority: toString(row.priority),
    status: normalizeStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toString(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableString(row.plan_start),
    plan_end: toNullableString(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeMemberRole(value: unknown): 'member' | 'observer' {
  return value === 'observer' ? 'observer' : 'member';
}

function normalizeMember(row: Record<string, unknown>): ProjectMember {
  return {
    user_id: toNumber(row.user_id),
    display_name: toString(row.display_name),
    member_role: normalizeMemberRole(row.member_role),
    is_pm: toBoolean(row.is_pm),
    open_task_count: toNumber(row.open_task_count),
  };
}

function normalizeDeliverable(
  row: Record<string, unknown>,
): { text: string; done: boolean } {
  return {
    text: toString(row.text),
    done: toBoolean(row.done),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: normalizeRecordArray(row.deliverables).map(
      normalizeDeliverable,
    ),
    paused_at: toNullableString(row.paused_at),
    created_at: toString(row.created_at),
    members: normalizeRecordArray(row.members).map(normalizeMember),
  };
}

interface ProjectListResponse {
  items?: unknown;
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<ProjectListResponse>('/projects', {
    query: params,
  });
  return normalizeRecordArray(response.items).map(normalizeProjectSummary);
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<unknown>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  if (!isRecord(row)) {
    return normalizeProjectDetail({});
  }
  return normalizeProjectDetail(row);
}
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  listProjects,
  type ProjectStatus,
  type ProjectSummary,
} from '../../api/projects';

type ElTagType = 'primary' | 'success' | 'warning' | 'danger' | 'info';

const STATUS_TEXT: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
};

const router = useRouter();

const allProjects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const activeStatus = ref('');
const keyword = ref('');
let loadSequence = 0;

const statusTabs = computed(() => {
  const projects = allProjects.value;
  return [
    { label: '全部', value: '', count: projects.length },
    {
      label: '进行中',
      value: 'active',
      count: projects.filter((project) => project.status === 'active').length,
    },
    {
      label: '已暂停',
      value: 'paused',
      count: projects.filter((project) => project.status === 'paused').length,
    },
    {
      label: '已完成',
      value: 'completed',
      count: projects.filter((project) => project.status === 'completed')
        .length,
    },
    {
      label: '已取消',
      value: 'cancelled',
      count: projects.filter((project) => project.status === 'cancelled')
        .length,
    },
  ];
});

const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (!status) return allProjects.value;
  return allProjects.value.filter((project) => project.status === status);
});

function statusLabel(status: ProjectStatus): string {
  return STATUS_TEXT[status] ?? status;
}

function priorityTagType(priority: string): ElTagType {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const trimmedKeyword = keyword.value.trim();
    const projects = await listProjects(
      trimmedKeyword ? { keyword: trimmedKeyword } : undefined,
    );
    if (sequence !== loadSequence) return;
    allProjects.value = projects;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

function selectStatus(value: string): void {
  activeStatus.value = value;
}

function handleKeywordSearch(): void {
  void load();
}

function handleRowClick(row: ProjectSummary): void {
  void router.push(`/projects/${row.id}`);
}

onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-list">
    <header class="project-list-head">
      <div>
        <h1>项目</h1>
        <p class="project-list-subtitle">
          项目只做协作与进度汇总，不做个人排名
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="allProjects.length === 0" description="暂无项目" />

    <template v-else>
      <div class="project-list-filters">
        <div class="project-status-tabs">
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            type="button"
            class="project-status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            :data-testid="`status-tab-${tab.value}`"
            @click="selectStatus(tab.value)"
          >
            {{ tab.label }}（{{ tab.count }}）
          </button>
        </div>
        <el-input
          v-model="keyword"
          class="project-keyword-input"
          placeholder="搜索项目名称或编号"
          clearable
          :prefix-icon="Search"
          data-testid="project-keyword-input"
          @keyup.enter="handleKeywordSearch"
          @clear="handleKeywordSearch"
        />
      </div>

      <el-empty
        v-if="filteredProjects.length === 0"
        description="没有符合条件的项目"
      />

      <el-table
        v-else
        :data="filteredProjects"
        class="project-table"
        data-testid="project-table"
        @row-click="handleRowClick"
      >
        <el-table-column label="编号" width="110">
          <template #default="{ row }">
            <span class="project-code">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column label="名称" min-width="180">
          <template #default="{ row }">
            <router-link
              :to="`/projects/${row.id}`"
              class="project-name-link"
              data-testid="project-name-link"
            >
              {{ row.name }}
            </router-link>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="project-status">
              <span
                class="project-status-dot"
                :data-status="row.status"
                aria-hidden="true"
              ></span>
              {{ statusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="PM" width="90">
          <template #default="{ row }">{{ row.pm_name }}</template>
        </el-table-column>
        <el-table-column label="成员数" width="80" align="right">
          <template #default="{ row }">{{ row.member_count }}</template>
        </el-table-column>
        <el-table-column label="任务" width="90" align="right">
          <template #default="{ row }">
            {{ row.task_accepted }}/{{ row.task_total }}
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160">
          <template #default="{ row }">
            <el-progress
              :percentage="row.progress"
              :stroke-width="6"
              :show-text="true"
            />
          </template>
        </el-table-column>
        <el-table-column label="周期" width="200">
          <template #default="{ row }">
            <span v-if="row.plan_start && row.plan_end">
              {{ row.plan_start }} ~ {{ row.plan_end }}
            </span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70" align="center">
          <template #default="{ row }">{{ row.difficulty }}</template>
        </el-table-column>
        <el-table-column label="优先级" width="80" align="center">
          <template #default="{ row }">
            <el-tag
              size="small"
              effect="plain"
              :type="priorityTagType(row.priority)"
            >
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </template>
  </section>
</template>

<style scoped>
.project-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.project-list-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.project-list-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.project-list-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.project-list-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.project-status-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.project-status-tab {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--fg-2);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.project-status-tab.is-active {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--surface-2);
}

.project-keyword-input {
  width: 260px;
}

.project-table {
  width: 100%;
}

.project-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.project-name-link {
  color: var(--accent);
  text-decoration: none;
}

.project-name-link:hover {
  text-decoration: underline;
}

.project-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.project-status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.project-status-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.project-status-dot[data-status='paused'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.project-status-dot[data-status='completed'] {
  border-color: var(--accent);
  background: var(--accent);
}

.project-status-dot[data-status='cancelled'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.project-list :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-list :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import {
  listProjects,
  type ProjectSummary,
} from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);

const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
    show_points: false,
  },
];

const ACTIVE_ONLY = [PROJECTS[0]];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: { template: '<div />' } },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  return mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockResolvedValue(PROJECTS);
});

describe('project list view', () => {
  it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('83%');
  });

  it('点「已暂停」标签只剩 paused 项目', async () => {
    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    await wrapper.find('[data-testid="status-tab-paused"]').trigger('click');
    await flushPromises();

    const rows = wrapper.findAll('.el-table__row');
    expect(rows).toHaveLength(1);
    expect(rows[0].text()).toContain('网关项目');
    expect(wrapper.text()).not.toContain('研发工作台');
  });

  it('接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects', async () => {
    mockedListProjects
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(PROJECTS);

    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-result').exists()).toBe(true);
    expect(wrapper.text()).toContain('加载失败');

    await wrapper.find('.el-result .el-button').trigger('click');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
  });

  it('空数组显示「暂无项目」', async () => {
    mockedListProjects.mockResolvedValue([]);

    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无项目');
  });

  it('筛选后空显示「没有符合条件的项目」', async () => {
    mockedListProjects.mockResolvedValue(ACTIVE_ONLY);

    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    await wrapper
      .find('[data-testid="status-tab-cancelled"]')
      .trigger('click');
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
  });

  it('无 project.create 权限不显示「新建项目」按钮', async () => {
    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    expect(wrapper.text()).not.toContain('新建项目');
  });

  it('关键词回车后重新请求 listProjects', async () => {
    const wrapper = mountView(['manager'], ['project.view']);
    await flushPromises();

    const input = wrapper.find('[data-testid="project-keyword-input"] input');
    expect(input.exists()).toBe(true);

    await input.setValue('研发');
    await input.trigger('keyup.enter');
    await flushPromises();

    const calls = mockedListProjects.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    expect(calls[calls.length - 1][0]).toEqual({ keyword: '研发' });
  });
});
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
</script>

<template>
  <section class="project-detail">
    <header class="project-detail-head">
      <h1>项目详情</h1>
    </header>
    <el-empty description="建设中" />
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.project-detail-head h1 {
  font-size: 20px;
  font-weight: 600;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.ts">>>
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/projects",
          name: "projects",
          component: () => import("@/views/projects/ProjectListView.vue"),
          meta: {
            title: "项目",
            roles: ["project.view"]
          }
        },
        {
          path: "/projects/:id",
          name: "project-detail",
          component: () => import("@/views/projects/ProjectDetailView.vue"),
          meta: {
            title: "项目详情",
            roles: ["project.view"],
            showLink: false
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
    {
      path: "/approval",
      name: "Approval",
      redirect: "/acceptance",
      meta: {
        icon: "ri/check-double-line",
        title: "审批与结算",
        rank: 2
      },
      children: [
        {
          path: "/acceptance",
          name: "acceptance",
          component: () => import("@/views/AcceptanceView.vue"),
          meta: {
            title: "验收中心",
            roles: ["acceptance.review"]
          }
        },
        {
          path: "/settlement",
          name: "settlement",
          component: () => import("@/views/SettlementView.vue"),
          meta: {
            title: "结算中心",
            roles: ["settlement.view"]
          }
        },
        {
          path: "/my-points",
          name: "my-points",
          component: () => import("@/views/MyPointsView.vue"),
          meta: {
            title: "我的积分与结算",
            roles: ["points.view"]
          }
        }
      ]
    },
    {
      path: "/collaboration",
      name: "Collaboration",
      redirect: "/support",
      meta: {
        icon: "ri/team-line",
        title: "协作",
        rank: 3
      },
      children: [
        {
          path: "/support",
          name: "support",
          component: () => import("@/views/support/SupportListView.vue"),
          meta: {
            title: "支持中心",
            roles: ["support.view"]
          }
        },
        {
          path: "/content-demand",
          name: "content-demand",
          component: () => import("@/views/ContentDemandView.vue"),
          meta: {
            title: "内容需求",
            roles: ["content.request.view"]
          }
        },
        {
          path: "/suggestions",
          name: "suggestions",
          component: () => import("@/views/SuggestionsView.vue"),
          meta: {
            title: "工作建议",
            roles: ["suggestions.view"]
          }
        },
        {
          path: "/notifications",
          name: "notifications",
          component: () => import("@/views/NotificationsView.vue"),
          meta: {
            title: "消息中心",
            roles: ["notification.view"]
          }
        }
      ]
    },
    {
      path: "/settings",
      name: "Settings",
      redirect: "/settings/users",
      meta: {
        icon: "ri/settings-3-line",
        title: "设置",
        rank: 4
      },
      children: [
        {
          path: "/settings/users",
          name: "settings-users",
          component: () => import("@/views/settings/UsersView.vue"),
          meta: {
            title: "用户管理",
            roles: ["user.manage"]
          }
        },
        {
          path: "/settings/roles",
          name: "settings-roles",
          component: () => import("@/views/settings/RolesView.vue"),
          meta: {
            title: "角色与权限",
            roles: ["role.manage"]
          }
        },
        {
          path: "/settings/org-units",
          name: "settings-org-units",
          component: () => import("@/views/settings/OrgUnitsView.vue"),
          meta: {
            title: "组织管理",
            roles: ["user.manage"],
            showLink: false
          }
        },
        {
          path: "/settings/work-types",
          name: "settings-work-types",
          component: () => import("@/views/settings/WorkTypesView.vue"),
          meta: {
            title: "工作类型",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/params",
          name: "settings-params",
          component: () => import("@/views/settings/ParamsView.vue"),
          meta: {
            title: "规则参数",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/calendar",
          name: "settings-calendar",
          component: () => import("@/views/settings/CalendarView.vue"),
          meta: {
            title: "工作日历",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/init",
          name: "settings-init",
          component: () => import("@/views/settings/InitView.vue"),
          meta: {
            title: "初始化",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/ai",
          name: "settings-ai",
          component: () => import("@/views/settings/AiSettingsView.vue"),
          meta: {
            title: "AI 设置",
            roles: ["settings.ai"]
          }
        }
      ]
    },
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
    {
      path: "/support/new",
      name: "support-new",
      component: () => import("@/views/support/SupportNewView.vue"),
      meta: {
        title: "新建支持单",
        roles: ["support.create"],
        showLink: false
      }
    },
    {
      path: "/support/:id",
      name: "support-detail",
      component: () => import("@/views/support/SupportDetailView.vue"),
      meta: {
        title: "支持单详情",
        roles: ["support.view"],
        showLink: false
      }
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("@/views/ProfileView.vue"),
      meta: {
        title: "个人中心",
        showLink: false
      }
    }
  ]
};

export default rdwRoutes;
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.spec.ts">>>
import { describe, expect, it } from "vitest";
import rdw from "./rdw";

type RouteMetaLike = {
  title?: unknown;
  roles?: unknown;
  showLink?: unknown;
};

type RouteNode = {
  path: string;
  name?: string;
  meta?: RouteMetaLike;
  children?: RouteNode[];
};

const root = rdw as unknown as RouteNode;

function flatten(nodes: RouteNode[]): RouteNode[] {
  return nodes.flatMap(node => [
    node,
    ...(node.children ? flatten(node.children) : [])
  ]);
}

function leafRoutes(node: RouteNode): RouteNode[] {
  const nodes = flatten(node.children ?? []);
  return nodes.filter(item => !item.children || item.children.length === 0);
}

function visibleLeafRoutes(node: RouteNode): RouteNode[] {
  return leafRoutes(node).filter(item => item.meta?.showLink !== false);
}

describe("rdw 路由模块", () => {
  it("包含旧路由表中 AppShell 之下的全部页面", () => {
    const actual = leafRoutes(root)
      .filter(item => typeof item.name === "string")
      .map(item => ({ path: item.path, name: item.name as string }));

    const expected = [
      { path: "/dashboard", name: "dashboard" },
      { path: "/my-work", name: "my-work" },
      { path: "/team-plan", name: "team-plan" },
      { path: "/tasks/new", name: "task-new" },
      { path: "/tasks/:id", name: "task-detail" },
      { path: "/acceptance", name: "acceptance" },
      { path: "/settlement", name: "settlement" },
      { path: "/my-points", name: "my-points" },
      { path: "/notifications", name: "notifications" },
      { path: "/suggestions", name: "suggestions" },
      { path: "/support", name: "support" },
      { path: "/support/new", name: "support-new" },
      { path: "/support/:id", name: "support-detail" },
      { path: "/content-demand", name: "content-demand" },
      { path: "/profile", name: "profile" },
      { path: "/settings/users", name: "settings-users" },
      { path: "/settings/org-units", name: "settings-org-units" },
      { path: "/settings/roles", name: "settings-roles" },
      { path: "/settings/work-types", name: "settings-work-types" },
      { path: "/settings/params", name: "settings-params" },
      { path: "/settings/calendar", name: "settings-calendar" },
      { path: "/settings/init", name: "settings-init" },
      { path: "/settings/ai", name: "settings-ai" }
    ];

    for (const item of expected) {
      expect(actual).toContainEqual(item);
    }
  });

  it("每个页面的 meta.roles 与旧 permission 一致", () => {
    const routes = leafRoutes(root);
    const rolesByName = new Map<string, string[]>([
      ["dashboard", ["workbench.view"]],
      ["my-work", ["mywork.view"]],
      ["team-plan", ["team_plan.view"]],
      ["projects", ["project.view"]],
      ["project-detail", ["project.view"]],
      ["task-new", ["task.create"]],
      ["task-detail", ["mywork.view"]],
      ["acceptance", ["acceptance.review"]],
      ["settlement", ["settlement.view"]],
      ["my-points", ["points.view"]],
      ["notifications", ["notification.view"]],
      ["suggestions", ["suggestions.view"]],
      ["support", ["support.view"]],
      ["support-new", ["support.create"]],
      ["support-detail", ["support.view"]],
      ["content-demand", ["content.request.view"]],
      ["settings-users", ["user.manage"]],
      ["settings-org-units", ["user.manage"]],
      ["settings-roles", ["role.manage"]],
      ["settings-work-types", ["config.admin"]],
      ["settings-params", ["config.admin"]],
      ["settings-calendar", ["config.admin"]],
      ["settings-init", ["config.admin"]],
      ["settings-ai", ["settings.ai"]]
    ]);

    for (const route of routes) {
      if (!route.name) continue;

      if (route.name === "profile") {
        expect(route.meta?.roles).toBeUndefined();
        continue;
      }

      const roles = Array.isArray(route.meta?.roles)
        ? (route.meta.roles as string[])
        : [];
      expect(roles).toEqual(rolesByName.get(route.name));
    }
  });

  it("详情页和新建页 showLink 为 false", () => {
    const routes = leafRoutes(root);
    const byName = new Map(
      routes.filter(item => item.name).map(item => [item.name as string, item])
    );

    expect(byName.get("task-detail")?.meta?.showLink).toBe(false);
    expect(byName.get("support-new")?.meta?.showLink).toBe(false);
    expect(byName.get("support-detail")?.meta?.showLink).toBe(false);
  });

  it("菜单分组与旧 menu.ts 一致", () => {
    const children = root.children ?? [];
    const groupNodes = children.filter(item => Array.isArray(item.children));

    expect(
      groupNodes.map(item => String(item.meta?.title ?? ""))
    ).toEqual(["工作", "审批与结算", "协作", "设置"]);

    const groups = groupNodes.map(item => ({
      title: String(item.meta?.title ?? ""),
      visibleChildren: (item.children ?? [])
        .filter(child => child.meta?.showLink !== false)
        .map(child => String(child.meta?.title ?? ""))
    }));

    expect(groups).toContainEqual({
      title: "工作",
      visibleChildren: ["工作台", "我的计划与任务", "团队计划", "项目", "新建任务"]
    });
    expect(groups).toContainEqual({
      title: "审批与结算",
      visibleChildren: ["验收中心", "结算中心", "我的积分与结算"]
    });
    expect(groups).toContainEqual({
      title: "协作",
      visibleChildren: ["支持中心", "内容需求", "工作建议", "消息中心"]
    });
    expect(groups).toContainEqual({
      title: "设置",
      visibleChildren: [
        "用户管理",
        "角色与权限",
        "工作类型",
        "规则参数",
        "工作日历",
        "初始化",
        "AI 设置"
      ]
    });
  });

  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(19);
  });
});
<<<END>>>