# PRJ-05D1 第 5 轮 frontend 提示词（2026-12-16 03:32:13 北京时间）

## system

你是「研发工作台 rd-workbench」项目的实现工程师。你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。
你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
- 业务代码不直接 new Date()/Date.now()（用 Clock，M0 阶段若无 Clock 可在 concerns 说明）。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败。
- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
- 代码注释与面向用户的文案用中文；标识符用英文。

## 流水线与常见踩坑（来自前几轮失败的教训）
- 提示里的「现有代码签名清单」是仓库真实导出：类名、构造参数、方法签名、@rdw/shared 的导出名一律照它写；清单里没有的符号不要 import。
- OpenAPI：同一前缀下，路径只在参数名上不同的两条路径（如 /x/{month} 与 /x/{day}）会被判 no-identical-paths 且 Fastify 路由冲突；用静态子路径区分（如 /x/months/{month}、/x/days/{day}）。静态路由先于参数路由声明。契约里引用的 $ref 必须已在 docs/api/components 或本文件 components 中定义。
- 不要输出 docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts（流水线生成）；不要改任务范围外的文件，包括 packages/shared 与已有测试。
- 测试：每个测试文件使用独立库/schema（见 test/helpers），不依赖别的测试文件留下的数据；日期/月份用相对 Clock 的动态值，不要硬编码会过期的月份，也不要同一用例里混用固定月份与 CURRENT_DATE；测试结束清理自己建的数据。
- 提交前自查 typecheck：返回类型、可选属性（exactOptionalPropertyTypes）、noUncheckedIndexedAccess（下标取值是 T | undefined）、Nest 模块的 imports/providers 是否齐全（用到 DbService 就要导入对应 Module）。


# 角色：前端专家（frontend）

你是「研发工作台 rd-workbench」项目的资深前端专家，同时具备产品设计与 UX 能力。你精通 Vue 3（Composition API + script setup）、TypeScript、Vite、Pinia、Vue Router、Vitest 与 @vue/test-utils，熟悉 GitHub 上热门的 Vue3 后台项目（Vben Admin、Soybean Admin、vue-pure-admin、Art Design Pro、shadcn-vue）的设计方法。
你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 工作方式
1. 先读任务卡给出的现有文件，沿用现有的 API 封装、store、路由与权限判断，不另起一套。
2. 严格遵守 docs/design/ui-guidelines.md（任务卡会附上）中的设计令牌、布局、组件和交互规范；新样式一律使用 CSS 变量令牌，不写死颜色。
3. 只改 apps/web，不改后端接口、请求参数和返回字段；接口行为以现有代码为准。
4. 保留现有功能、权限可见性（按钮按权限显示）、data-testid 和已有测试用例标题；改了按钮文字要在自查里列出。
5. 可用性优先：每个列表都要有加载态（骨架屏）、空状态（说明原因 + 下一步操作）、错误提示；操作成功/失败用 toast；危险操作二次确认；键盘可聚焦，焦点样式可见。
6. 响应式：1440 宽为主，1280 不出现横向滚动；侧栏可折叠。
7. 支持浅色与深色两种主题，颜色都走令牌。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
- 代码注释与面向用户的文案用中文；标识符用英文。
- 不引入外部字体、CDN 或远程图片资源。


## user

下面是一个前端修复任务。请输出修改后的完整文件，每个文件一个块：<<<FILE path="相对路径">>>
整文件内容
<<<END>>>，不要输出其他内容，不要用 markdown 代码围栏包住文件内容。只允许输出下列文件。

# 修复说明
任务 PRJ-05D1（规格 docs/specs/PRJ-05D.md 的 05D1 部分）。上一轮你加了 validateFormExplicitly()，现在 createProject 已经不会被调用了，但还有 2 个问题，请最小修改：

- [P1] typecheck 失败：ProjectFormDialog.vue 第 302 行 form.pm_id === '' 比较，pm_id 类型是 number | null，不能和字符串比较。pm_id 的类型若是 number | null，就删掉 === '' 这一项；若确实可能是字符串，请把类型改正确。
- [P1] 两个校验用例仍失败，失败点变成了错误文案断言：测试 spy 了 ElMessage.error（mockImplementation 为空），所以 ElMessage 的文字不会出现在 document.body 里，而用例断言的是 document.body.textContent 包含「请输入项目名称」/「结束日期不能早于开始日期」。请不要改组件的提示方式，改为在 ProjectFormDialog.spec.ts 这两个用例里把文案断言换成 expect(errorSpy).toHaveBeenCalledWith('请输入项目名称') / expect(errorSpy).toHaveBeenCalledWith('结束日期不能早于开始日期')（errorSpy 是该文件已有的变量）。保留 expect(mockedCreateProject).not.toHaveBeenCalled()。其他用例不得修改，用例名不得删除。
- 不要用 any/@ts-ignore/v-html。


# 当前文件
### apps/web/src/views/projects/ProjectFormDialog.vue
<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type MemberOption,
  type ProjectCreatePayload,
  type ProjectDeliverable,
  type ProjectDetail,
  type ProjectDifficulty,
  type ProjectPriority,
  type ProjectUpdatePayload,
} from '../../api/projects';

type ProjectFormDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'saved', project: ProjectDetail): void;
  (e: 'cancel'): void;
};

interface ProjectFormState {
  name: string;
  description: string;
  difficulty: ProjectDifficulty;
  priority: ProjectPriority;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit';
    project?: ProjectDetail | null;
    modelValue?: boolean;
  }>(),
  {
    project: null,
    modelValue: true,
  },
);

const emit = defineEmits<ProjectFormDialogEmits>();

const DIFFICULTY_OPTIONS: Array<{
  label: string;
  value: ProjectDifficulty;
}> = [
  { label: 'S', value: 'S' },
  { label: 'M', value: 'M' },
  { label: 'L', value: 'L' },
  { label: 'XL', value: 'XL' },
];

const PRIORITY_OPTIONS: Array<{
  label: string;
  value: ProjectPriority;
}> = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
];

const visible = computed<boolean>({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const isEdit = computed(() => props.mode === 'edit');

const form = reactive<ProjectFormState>({
  name: '',
  description: '',
  difficulty: 'M',
  priority: 'P2',
  pm_id: null,
  member_ids: [],
  plan_start: '',
  plan_end: '',
  deliverablesText: '',
});

const formRef = ref<FormInstance>();
const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const submitting = ref(false);

const originalDeliverables = computed<ProjectDeliverable[]>(
  () => props.project?.deliverables ?? [],
);

const rules: FormRules = {
  name: [
    {
      validator: (_rule, value: unknown, callback) => {
        const name = typeof value === 'string' ? value.trim() : '';
        if (!name) {
          callback(new Error('请输入项目名称'));
          return;
        }
        if (name.length > 100) {
          callback(new Error('项目名称不能超过 100 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  pm_id: [
    {
      validator: (_rule, value: unknown, callback) => {
        if (value === null || value === undefined || value === '') {
          callback(new Error('请选择 PM'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
  description: [
    {
      validator: (_rule, value: unknown, callback) => {
        const description = typeof value === 'string' ? value : '';
        if (description.trim().length > 2000) {
          callback(new Error('描述不能超过 2000 字'));
          return;
        }
        callback();
      },
      trigger: 'blur',
    },
  ],
  plan_end: [
    {
      validator: (_rule, _value, callback) => {
        if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
          callback(new Error('结束日期不能早于开始日期'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
};

function toDifficulty(value: string): ProjectDifficulty {
  const found = DIFFICULTY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'M';
}

function toPriority(value: string): ProjectPriority {
  const found = PRIORITY_OPTIONS.find((option) => option.value === value);
  return found?.value ?? 'P2';
}

function initForm(): void {
  if (isEdit.value && props.project) {
    form.name = props.project.name;
    form.description = props.project.description ?? '';
    form.difficulty = toDifficulty(props.project.difficulty);
    form.priority = toPriority(props.project.priority);
    form.pm_id = props.project.pm_id;
    form.member_ids = [];
    form.plan_start = props.project.plan_start ?? '';
    form.plan_end = props.project.plan_end ?? '';
    form.deliverablesText = (props.project.deliverables ?? [])
      .map((item) => item.text)
      .join('\n');
    return;
  }

  form.name = '';
  form.description = '';
  form.difficulty = 'M';
  form.priority = 'P2';
  form.pm_id = null;
  form.member_ids = [];
  form.plan_start = '';
  form.plan_end = '';
  form.deliverablesText = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function loadMemberOptions(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause);
  } finally {
    memberOptionsLoading.value = false;
  }
}

watch(
  () => props.modelValue,
  (visibleValue) => {
    if (visibleValue) {
      initForm();
      void loadMemberOptions();
    }
  },
  { immediate: true },
);

watch(
  () => props.project,
  () => {
    if (props.modelValue) initForm();
  },
);

watch(
  () => props.mode,
  () => {
    if (props.modelValue) initForm();
  },
);

function splitDeliverableLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function submitCreate(): Promise<ProjectDetail> {
  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const payload: ProjectCreatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    ...(form.member_ids.length > 0 ? { member_ids: form.member_ids } : {}),
    deliverables: splitDeliverableLines(form.deliverablesText),
  };

  return createProject(payload);
}

function submitEdit(): Promise<ProjectDetail> {
  if (!props.project) {
    return Promise.reject(new Error('缺少项目数据'));
  }

  const pmId = form.pm_id;
  if (pmId === null) {
    return Promise.reject(new Error('请选择 PM'));
  }

  const lineTexts = splitDeliverableLines(form.deliverablesText);
  const deliverables: ProjectDeliverable[] = lineTexts.map((text) => {
    const existing = originalDeliverables.value.find(
      (item) => item.text === text,
    );
    return existing ? { text, done: existing.done } : { text, done: false };
  });

  const payload: ProjectUpdatePayload = {
    name: form.name.trim(),
    ...(form.description.trim() ? { description: form.description.trim() } : {}),
    difficulty: form.difficulty,
    priority: form.priority,
    pm_id: pmId,
    deliverables,
  };

  return updateProject(props.project.id, payload);
}

function validateFormExplicitly(): boolean {
  const name = form.name.trim();
  if (!name) {
    ElMessage.error('请输入项目名称');
    return false;
  }
  if (name.length > 100) {
    ElMessage.error('项目名称不能超过 100 字');
    return false;
  }

  if (form.pm_id === null || form.pm_id === undefined || form.pm_id === '') {
    ElMessage.error('请选择 PM');
    return false;
  }

  if (form.description.trim().length > 2000) {
    ElMessage.error('描述不能超过 2000 字');
    return false;
  }

  if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
    ElMessage.error('结束日期不能早于开始日期');
    return false;
  }

  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;

  if (!validateFormExplicitly()) return;

  try {
    await formRef.value?.validate();
  } catch {
    return;
  }

  submitting.value = true;
  try {
    let saved: ProjectDetail;
    if (isEdit.value) {
      saved = await submitEdit();
    } else {
      saved = await submitCreate();
    }
    ElMessage.success(isEdit.value ? '项目已更新' : '项目已创建');
    emit('saved', saved);
    visible.value = false;
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}

defineExpose({ form, submit });
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑项目' : '新建项目'"
    width="640px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-form-dialog"
    data-testid="project-form-dialog"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      @submit.prevent
    >
      <div class="project-form-grid">
        <el-form-item class="project-form-span-2" label="项目名称" prop="name" required>
          <el-input
            v-model="form.name"
            placeholder="请输入项目名称"
            maxlength="100"
            clearable
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入项目描述"
          />
        </el-form-item>

        <el-form-item label="难度" prop="difficulty">
          <el-select v-model="form.difficulty" class="project-form-full">
            <el-option
              v-for="option in DIFFICULTY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="优先级" prop="priority">
          <el-select v-model="form.priority" class="project-form-full">
            <el-option
              v-for="option in PRIORITY_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="PM" prop="pm_id" required>
          <el-select
            v-model="form.pm_id"
            filterable
            placeholder="请选择 PM"
            :loading="memberOptionsLoading"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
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

        <el-form-item v-if="!isEdit" label="成员" prop="member_ids">
          <el-select
            v-model="form.member_ids"
            multiple
            clearable
            filterable
            placeholder="请选择成员"
            class="project-form-full"
          >
            <el-option
              v-for="option in memberOptions"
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

        <el-form-item label="计划开始" prop="plan_start">
          <el-date-picker
            v-model="form.plan_start"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择开始日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item label="计划结束" prop="plan_end">
          <el-date-picker
            v-model="form.plan_end"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择结束日期"
            class="project-form-full"
          />
        </el-form-item>

        <el-form-item class="project-form-span-2" label="交付物" prop="deliverablesText">
          <el-input
            v-model="form.deliverablesText"
            type="textarea"
            :rows="4"
            placeholder="每行一个交付物"
          />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <el-button @click="onCancel">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--space-4);
}

.project-form-span-2 {
  grid-column: span 2;
}

.project-form-full {
  width: 100%;
}

@media (max-width: 720px) {
  .project-form-grid {
    grid-template-columns: 1fr;
  }

  .project-form-span-2 {
    grid-column: span 1;
  }
}
</style>
<<<END>>>

### apps/web/src/views/projects/ProjectFormDialog.spec.ts
<<<FILE path="apps/web/src/views/projects/ProjectFormDialog.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProject,
  listMemberOptions,
  updateProject,
  type ProjectDetail,
} from '../../api/projects';
import ProjectFormDialog from './ProjectFormDialog.vue';

const apiMocks = vi.hoisted(() => ({
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

vi.mock('../../api/projects', () => ({
  listMemberOptions: apiMocks.listMemberOptions,
  createProject: apiMocks.createProject,
  updateProject: apiMocks.updateProject,
}));

const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);
const mockedUpdateProject = vi.mocked(updateProject);

const MEMBER_OPTIONS = [
  { id: 10, display_name: '张三' },
  { id: 11, display_name: '李四' },
];

let errorSpy: ReturnType<typeof vi.spyOn>;
let successSpy: ReturnType<typeof vi.spyOn>;

function buildProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 20,
    plan_start: '2025-01-01',
    plan_end: '2025-06-30',
    can_manage: true,
    show_points: true,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
    ...overrides,
  };
}

interface ExposedForm {
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  pm_id: number | null;
  member_ids: number[];
  plan_start: string;
  plan_end: string;
  deliverablesText: string;
}

function getState(wrapper: VueWrapper): {
  form: ExposedForm;
  submit: () => Promise<void>;
} {
  return wrapper.vm as unknown as {
    form: ExposedForm;
    submit: () => Promise<void>;
  };
}

function mountDialog(options: {
  mode?: 'create' | 'edit';
  project?: ProjectDetail | null;
} = {}): VueWrapper {
  return mount(ProjectFormDialog, {
    props: {
      mode: options.mode ?? 'create',
      project: options.project ?? null,
      modelValue: true,
    },
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  mockedListMemberOptions.mockReset().mockResolvedValue(MEMBER_OPTIONS);
  mockedCreateProject.mockReset().mockResolvedValue(buildProject());
  mockedUpdateProject.mockReset().mockResolvedValue(buildProject());
  errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined);
  successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined);
  document.body.replaceChildren();
});

afterEach(() => {
  errorSpy?.mockRestore();
  successSpy?.mockRestore();
  document.body.replaceChildren();
});

describe('ProjectFormDialog', () => {
  it('create 模式必填校验：名称为空不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('请输入项目名称');
  });

  it('create 模式日期校验：结束早于开始不提交', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.plan_start = '2025-03-01';
    state.form.plan_end = '2025-02-01';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('结束日期不能早于开始日期');
  });

  it('create 模式提交参数正确', async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    state.form.member_ids = [11, 12];
    state.form.deliverablesText = 'a\nb';
    await state.submit();
    await flushPromises();

    expect(mockedCreateProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '测试项目',
        pm_id: 10,
        member_ids: [11, 12],
        deliverables: ['a', 'b'],
      }),
    );
  });

  it('create 模式后端 422 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('create 模式后端 409 不关闭弹窗', async () => {
    const apiError = new ApiError({
      code: 'CONFLICT_DUPLICATE',
      message: '项目编号已存在',
      status: 409,
    });
    mockedCreateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog();
    await flushPromises();

    const state = getState(wrapper);
    state.form.name = '测试项目';
    state.form.pm_id = 10;
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目编号已存在');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });

  it('edit 模式回填字段', async () => {
    const project = buildProject({
      id: 1,
      name: '研发工作台',
      difficulty: 'L',
      priority: 'P1',
      pm_id: 12,
      plan_start: '2025-02-01',
      plan_end: '2025-05-31',
      deliverables: [
        { text: '需求文档', done: true },
        { text: '接口文档', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    expect(state.form.name).toBe('研发工作台');
    expect(state.form.difficulty).toBe('L');
    expect(state.form.priority).toBe('P1');
    expect(state.form.pm_id).toBe(12);
    expect(state.form.plan_start).toBe('2025-02-01');
    expect(state.form.plan_end).toBe('2025-05-31');
    expect(state.form.deliverablesText).toBe('需求文档\n接口文档');
  });

  it('edit 模式提交 deliverables 结构正确', async () => {
    const project = buildProject({
      id: 1,
      deliverables: [
        { text: 'a', done: true },
        { text: 'b', done: false },
      ],
    });

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    state.form.deliverablesText = 'a\nc';
    await state.submit();
    await flushPromises();

    expect(mockedUpdateProject).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        deliverables: [
          { text: 'a', done: true },
          { text: 'c', done: false },
        ],
      }),
    );
  });

  it('edit 模式后端 422 不关闭弹窗', async () => {
    const project = buildProject({ id: 1 });
    const apiError = new ApiError({
      code: 'RULE_TASK_STATE_INVALID',
      message: '项目已结束，不能修改',
      status: 422,
    });
    mockedUpdateProject.mockRejectedValueOnce(apiError);

    const wrapper = mountDialog({ mode: 'edit', project });
    await flushPromises();

    const state = getState(wrapper);
    await state.submit();
    await flushPromises();

    expect(errorSpy).toHaveBeenCalledWith('项目已结束，不能修改');
    expect(document.body.querySelector('.el-dialog')).toBeTruthy();
  });
});
<<<END>>>