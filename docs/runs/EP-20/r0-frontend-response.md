# EP-20 第 0 轮 frontend 原始回复（2026-12-16 01:50:28 北京时间）

<details><summary>思考过程</summary>

我们需要完成 EP-20：将 EvidencePanel.vue 和 TaskBoard.vue 迁移到 Element Plus，更新对应 spec。可写四个文件。必须遵守规则。需要查看现有代码和 specs，已提供。需要输出完整文件内容。

先分析 EvidencePanel.vue：当前 import BaseButton, BaseEmpty, FormTextarea。按 EP-20，FormTextarea 换成 el-input type=textarea 保留标签、行数、placeholder、v-model 和字数统计显示。需要标签「证据说明」可以用 el-form-item？但不要引入 el-form，简单用 label 包裹？现有组件结构 header, 然后 FormTextarea 自带 label。迁移后可以用 el-input 前面加 span label，或者用 el-form-item（需 el-form 包裹）。注意样式保持一致，CSS 变量。规范要求样式只用 CSS 变量。我们可以自己定义 label。但 el-input 自带 label? 不，el-input 有 slots prepend/append，但 label 需要 el-form-item 才有 label。但可以手动放一个 label 元素。现有 FormTextarea 可能包含 label 显示。我们用：
<label class="evidence-label" for="evidence-textarea">证据说明</label>
<el-input id="evidence-textarea" v-model="text" type="textarea" :rows="4" placeholder="请填写 ≥50 字的证据说明" show-word-limit? 注意字数统计显示由 header 中的 count 显示，需保留 length/min。不要 show-word-limit 可能重复。保留 header 的 count。el-input 不支持 maxlength word limit unless show-word-limit。我们保留现有 header 计数，el-input 不加 maxlength。测试里 wrapper.find('textarea') 仍有效，因为 el-input textarea 渲染出 textarea。按钮换成 el-button type=primary，保留 disabled, loading, 点击。注意 el-button 的 loading 会添加 class，不改变 disabled 绑定。测试里找 button => text '提交证据'，然后 attributes('disabled')。Element Plus el-button disabled 是否会设置原生 disabled 属性？el-button 内部 button :disabled="disabled || loading"，所以 attributes('disabled') 应该是存在的。注意如果 loading true 时 disabled 也 true；但测试中 loading false，所以 ok。但是 el-button 是组件，findAll('button') 可能找到多个？el-button 渲染单 button。可以。

BaseEmpty 换成 el-empty description="暂未提交证据"。注意 el-empty 默认插槽/description prop 显示，不用 image。测试检查 text 包含 '暂未提交证据'。

证据列表保留，但「迟交」标记可用 el-tag type="danger" size="small"。测试 text 包含 '迟交'，没问题。当前代码是 span evidence-late。可改用 el-tag。

样式：只用 CSS 变量，风格细边框圆角无阴影。已经符合。但引入 Element Plus 后有一些默认样式，我们可能要调整。特别 el-empty 默认描述文字大小可能，但不用太担心。保持现有 style 或者微调。

注意在 EvidencePanel.vue 中不再 import components/base 和 components/form。测试中需要 global.plugins 加 ElementPlus。spec 更新。

再看 TaskBoard.vue：BaseEmpty 换成 el-empty description="暂无任务"，可以 image-size 小一点，如 :image-size="60"。BaseTag 换成 el-tag size="small"。保留 5 列、卡片内容和跳转。当前使用 RouterLink 组件，不是组件导入，是全局组件？在模板使用 <RouterLink>，Vue 全局注册，测试中 stub RouterLink 用 global stubs。没问题。但如果我们改成 Element Plus，仍用 RouterLink。注意 el-tag 颜色：需要根据优先级映射 type。原来的 BaseTag color="info" size="sm" 只是 info。要求「优先级 BaseTag 换成 el-tag size="small"」，没有明确映射，可都用 info? 但不同优先级也许要不同。EP-20 只说换成 el-tag，没说映射，最小修改且不改变逻辑可保持 color="info" 对应 type="info"。Element Plus el-tag 的 type 可以是 primary/success/info/warning/danger。原代码 BaseTag color="info"，所以 el-tag type="info" size="small"。但注意 TaskBoard.spec 只检查任务文本，不检查 tag。但考虑到有的优先级都应显示为 info？可能会失去原有颜色，但原 BaseTag color="info" 本来就是 info，所以用 type="info" 合理。

TaskBoard.spec.ts：需要 import ElementPlus and mount with global.plugins。遵循 T-9 规则第7条：global.plugins 加 ElementPlus，不 stub Teleport。但本组件没有 teleport（el-empty 不 teleport，el-tag 不 teleport）。所以无需 attachTo body。spec 更新 import ElementPlus from 'element-plus'，然后 global: { plugins: [ElementPlus], stubs: { RouterLink: ... } }。注意已有 global 常量，修改即可。不能删除已有用例名。断言意图不变。保留原测试。

注意 spec 中 vi.mock 路径 '../../api/evidence' 在 EvidencePanel.spec.ts 中保持不变。由于组件现在可能 import ElementPlus? 组件本身不 import ElementPlus，由于 main.ts 全量注册，在测试中需要 global.plugins 提供 ElementPlus。EvidencePanel.spec 需要 import ElementPlus 并 mount 时 global.plugins。[注意组件里模板使用 el-* 组件，测试时需要安装插件] 需要在现有 mount 调用添加 global: { plugins: [ElementPlus] }。两个测试文件都需改。

要保证 typecheck: 在 spec 中引入 ElementPlus 类型？应该没问题。

注意 EvidencePanel.vue 中的 el-input 需要 `v-model="text"` 类型为 string，没问题。需要确保 label 关联。

表单可以用 el-form-item label="证据说明" 而不用 el-form？可以单独使用 el-form-item，但不推荐？也可以。Element Plus 的 el-form-item 可以在没有 el-form 下使用，但 label 显示为 inline？它会生成 label for，但 label 样式基于 el-form 上下文。可能样式不理想。我们手动 label 更简单。

EvidencePanel.vue 的样式里 .evidence-panel 已有。添加 .evidence-label 样式确保与 h2 类似。确保 el-textarea 宽度 100%。可能需要全局样式覆盖？组件 scoped 可以给 el-input 设置 width: 100%; 但 el-input 是组件，scoped 属性选择器能否作用到内部？使用 :deep() 或直接在 el-input 上 style。现有模板中可以直接 style="width: 100%"? 因为 scoped 对子组件根元素有作用，但样式加在 el-input 根上需要 :deep。可以采用 `:deep(.el-textarea) { width: 100%; }` 确保。添加。但注意，Element Plus textarea 默认宽度 100%，应该可以。保险加。

对于 el-empty 的描述字体可能较大，检查测试只包含文字。任务详情页同卡片有其他 el-empty 用法。

我们需要保持 props 和 emit 不变，提交校验不变。

特别检查：目前的 `length = computed(() => [...text.value].length)` 使用扩展运算符计数 Unicode 码点，el-input 的 v-model 是 string，不会影响。

按钮 disabled 计算：当前 disabled = tooShort || !canSubmit || submitting。测试 49 字时 button disabled。检查 el-button 的 disabled 会渲染 disabled 属性。若按钮 loading 属性同时设置，disabled 仍存在。测试没问题。

Potential issue: el-button `loading` 会显示加载图标并可能将 disabled 设为 true? 我们绑定 `:disabled="disabled"` 和 `:loading="submitting"`，在 submitting true 时 disabled 也 true。正常。

现在写 EvidencePanel.vue 完整文件：

注意保留 style 中某些旧样式比如 evidence-version, evidence-time 等。新增 el-tag 样式可能不需要。对于 el-empty，要调整与面板间距，可加类。

TaskBoard.vue：style 中已有 .board-column 等。更新模板：
- col empty: `<el-empty v-if="tasksOf(column.key).length === 0" description="暂无任务" :image-size="60" />`
- card 内 `<el-tag size="small" type="info">{{ task.priority }}</el-tag>` 注意 el-tag 是块级？不需要，加 class 可能，但保留。Element Plus tag 默认 font-size 可能和原来 BaseTag 不同。可以加 class="board-priority-tag" 并样式确保字体大小。但最小修改可不加。注意标签在 card 中和其他 span 并列，flex column 下没问题。

style 里可能需要调整 .board-card 中 el-tag 的宽度? 它会按照内容大小，默认 inline-flex。可以加 `align-self: flex-start;` 让标签不撑满。使用 scoped 对 el-tag 根需要 :deep 或直接 el-tag 类？如果不加，标签会占满整行？el-tag 默认 inline-flex，不会占满，但作为 flex item 在 column 中会拉伸？在 flex column 中，align-items 默认 stretch，这会让子项在交叉轴拉伸到父容器宽度，包括 el-tag 可能宽度拉伸到与卡片同宽？Element Plus tag 根元素 style 是 inline-flex，但作为 flex item 的 align-self 默认 auto，受父 align-items: stretch 影响，宽度被拉伸。为保持标签紧凑，应给标签设置 align-self: flex-start。可以在 el-tag 上加 class="board-tag" 并在 CSS 中 .board-tag { align-self: flex-start; } 或者用:deep。加 class 在 el-tag 上即可。简单。

对于卡片 RouterLink，当前 class="board-card"，保留。没有 import RouterLink，全局组件。测试 stub 正常。

现在更新 spec 文件：

EvidencePanel.spec.ts 完整：
- import ElementPlus from 'element-plus'
- beforeEach same
- 每个 mount 添加 global: { plugins: [ElementPlus] }
- 注意第一个测试中查找 textarea，使用 `wrapper.find('textarea')`，Element Plus textarea 渲染后查找没问题。
- 按钮查找 findAll('button')，现在可能 Element Plus 会渲染其他 button？el-button 只有一个 button。没问题。
- 按钮对象赋值后点击。可能 button 是 DOMWrapper，调用 trigger click 可用。
- 第二个/第三个测试同样。

由于 ElementPlus 插件可能在测试环境依赖 ResizeObserver 或 CSS? 或许需要 mock？既然其他 Element Plus spec 已经这样用，我们保持一致。但注意 EvidencePanel 不涉及复杂组件，仅 el-input, el-button, el-empty, el-tag。应没问题。

TaskBoard.spec.ts 完整：
- import ElementPlus from 'element-plus'
- global constant update plugins。
其余不变。

要考虑 typecheck: import ElementPlus from 'element-plus' 默认导出是插件对象，类型为 Plugin。测试中可用。注意在 spec 中 ElementPlus 可能未在 tsconfig 中提供类型？但项目已有 element-plus 依赖类型。没问题。

最终验证：自查 D1: 两个组件不再 import components/base 或 components/form。我们确保 EvidencePanel.vue 中不导入 base/form；TaskBoard.vue 不导入 base。TaskBoard.vue 可能不需要任何 import Element Plus 组件，因为全局注册。OK。

证据面板中的 label：可以像：
<label class="evidence-label" for="evidence-text">证据说明</label>
<el-input id="evidence-text" v-model="text" type="textarea" :rows="4" placeholder="请填写 ≥50 字的证据说明" />
注意 label for 对应 id。测试不关心 label。

字数统计 display 保留 header 中的 evidence-count，和原来一样。

错误提示 p 保留。

如果需要 el-input show-word-limit? 不添加。

Data-testid 保留？没有要求。

关于「迟交」标签：使用 el-tag type="danger" size="small" 并添加 class? 目前测试只看文本 '迟交'，没问题。需确保样式：原来的 .evidence-late 颜色 dangerous。el-tag type danger 自动红色。可移除 .evidence-late 样式避免冲突。但保留也不影响，因为 class 不再使用。可以去掉避免无用样式，但保留也行。最小修改：使用 `<el-tag v-if="item.isLate" type="danger" size="small" class="evidence-late-tag">迟交</el-tag>`，然后样式可加 margin-left。但 el-tag 自带 margin? 没有。需要加 margin-left: 5px。原 .evidence-late 有 margin-left。我们可以给 el-tag 添加 class "evidence-late-tag" 并设置 margin-left: 5px; 或继续用 evidence-late class 于 el-tag 上？Element Plus 组件接受的 class 会合并到根元素，可以保留 class="evidence-late" 然后原 CSS 仍能作用到根元素吗？el-tag 根组件会接受 class 透传，在 scoped CSS 中，因为组件根元素有 data-v 属性，作用到。但根元素包含子 span，class 上设置 color 和 margin-left 会作用。原 .evidence-late 是 class selector，没有问题。但 el-tag 默认有自己的颜色样式，如果我们 class .evidence-late color 会被 el-tag 的 type=danger 覆盖？其实 type=danger 的 el-tag 使用 CSS 变量，class .evidence-late 的 color 可能被组件内部样式覆盖，但 margin-left 会生效。因为我们用 el-tag type=danger 已给红色，不必用 evidence-late 设置颜色。但原 class evidence-late 设置了 color: var(--state-danger)，可能与 el-tag 的文本颜色一致，无妨。为了避免样式冲突，最好只添加 margin-left 的类，不利用原 evidence-late。使用 `class="evidence-late-tag"` 并在样式中 margin-left: 5px; 不设置 color，由 el-tag type 控制。保留原 .evidence-late 类可能会冲突，但如果我们不再用 class evidence-late 在模板上，就无关。删除原 .evidence-late 样式也可以。

为了最小改动，直接使用 el-tag 并加 class="evidence-late-tag" 且样式 margin-left: 5px。同时从样式中删除 .evidence-late 选择器，因为没用到。但去掉可能也算小改。也可以保留，无影响。但是保留 unused CSS 不好。我们可以保留 .evidence-late，但模板不再使用，不报错。但为整洁可删除。但删除需小心其他引用；本组件内只有此模板使用。当前模板之前使用 span evidence-late，替换为 el-tag 后不再使用。删除选择器没问题。但 spec 不检查。我们可以保留原选择器，避免改动。其实也许保留对 el-tag 有影响？不会，因为不再有 class。只有无类。就保留。

关于 el-empty：el-empty 默认 img 显示，description prop 文字。在 EvidencePanel 中，当 evidence.length === 0 显示 el-empty。测试第三个用例还检查当 canSubmit false 时不显示表单和提交按钮，但显示 el-empty？第三个用例 props evidence [created] canSubmit false，所以 evidence.length 非 0，显示 list，el-empty 不渲染。ok。

对于第一个用例，evidence 默认 []，canSubmit true，所以面板显示 el-empty 以及提交表单？注意模板顺序：先 canSubmit 表单，然后 if evidence.length===0 show empty; else list。所以会同时显示表单和 empty？现有代码也是这样，BaseEmpty 与表单同时显示。测试只关注提交按钮和计数。没问题。

但 BaseEmpty 原来的描述是「暂未提交证据」；el-empty 同样。

Potential issue: 测试第一个用例中，点击按钮后，submitEvidence 被调用，然后 text 清空，emit submitted，但列表可能更新。测试断言 mockedSubmit 被调用以及 emitted。注意按钮点击后，因为 el-button 可能异步？我们 flushPromises 覆盖。

Ok.

Now create final JSON meta. Need include files list. status DONE, concerns maybe none or mention about Element Plus test plugin and possible need for ResizeObserver? should be fine.

Write files with full content.

Let's craft EvidencePanel.vue:

Important: Should import no base/form; no need import Element Plus. We may import type? not needed.

Template:
```
<section class="evidence-panel">
  <header class="evidence-head">
    <h2>证据与验收</h2>
    <span class="evidence-count" :class="{ 'evidence-count--danger': tooShort }">
      {{ length }}/{{ MIN_EVIDENCE_CHARS }}
    </span>
  </header>

  <template v-if="canSubmit">
    <label class="evidence-label" for="evidence-text">证据说明</label>
    <el-input
      id="evidence-text"
      v-model="text"
      type="textarea"
      :rows="4"
      placeholder="请填写 ≥50 字的证据说明"
    />

    <p v-if="error" class="evidence-error" role="alert">{{ error }}</p>

    <div class="evidence-actions">
      <el-button
        type="primary"
        size="small"
        :disabled="disabled"
        :loading="submitting"
        @click="submit"
      >
        提交证据
      </el-button>
    </div>
  </template>

  <el-empty v-if="evidence.length === 0" description="暂未提交证据" />
  <ul v-else class="evidence-list">
    <li v-for="item in evidence" :key="item.id">
      <div class="evidence-version">
        V{{ item.version }}
        <el-tag
          v-if="item.isLate"
          type="danger"
          size="small"
          class="evidence-late-tag"
        >
          迟交
        </el-tag>
      </div>
      <p class="evidence-time">{{ item.submittedAt }}</p>
      <p class="evidence-text">{{ item.text }}</p>
    </li>
  </ul>
</section>
```

scss: add:
```
.evidence-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--fg-2);
  margin-bottom: 2px;
}
.evidence-late-tag {
  margin-left: 5px;
}
```
Note need ensure label width. Maybe use label class.

`:deep(.el-textarea) { width: 100%; }` maybe not needed but add.

Also adjust `.evidence-actions` maybe button default size small? set size="small" as EP says? EP says el-button type="primary" but not necessarily size. We can keep size="small" to match existing BaseButton size sm? Yes original used size="sm". Element Plus size="small" appropriate.

Style `.evidence-panel` gap 8. Should be fine.

Potential type issue: `el-button` `type` prop expects "" | "primary" etc, ok. `size` expects "large" | "default" | "small", ok.

Now TaskBoard.vue:
```
<template>
  <div class="task-board">
    <section v-for="column in COLUMNS" :key="column.key" class="board-column">
      <header class="board-column-head">
        <span>{{ column.label }}</span>
        <span class="board-column-count">{{ tasksOf(column.key).length }}</span>
      </header>
      <div class="board-cards">
        <el-empty
          v-if="tasksOf(column.key).length === 0"
          description="暂无任务"
          :image-size="60"
        />
        <RouterLink
          v-for="task in tasksOf(column.key)"
          :key="task.id"
          :to="`/tasks/${task.id}`"
          class="board-card"
        >
          <span class="board-card-title">{{ task.title }}</span>
          <span class="board-card-meta">{{ task.taskNo }} · {{ task.dueDate }}</span>
          <el-tag size="small" type="info" class="board-tag">
            {{ task.priority }}
          </el-tag>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
```
style:
```
.board-tag {
  align-self: flex-start;
}
```
Add to existing style.

Should also maybe adjust `.board-card` is router link flex column, el-tag as flex item. align-self works.

Potential issue: `RouterLink` global component in template with `<RouterLink>` uppercase recognized. In Vue SFC, it is registered globally. Fine.

Now specs.

EvidencePanel.spec.ts:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

vi.mock('../../api/evidence', () => ({
  submitEvidence: vi.fn(),
}));

import EvidencePanel from './EvidencePanel.vue';
import { submitEvidence } from '../../api/evidence';
import type { Evidence } from '../../api/evidence';
...
function mountPanel(props = {}) {
  return mount(EvidencePanel, {
    props,
    global: { plugins: [ElementPlus] }
  });
}
```
But existing test has direct mount. We can modify each call to include global. Simpler modify each mount object.

Same for TaskBoard.spec.ts.

Note in EvidencePanel.spec, `button` variable obtained from `wrapper.findAll('button').find(...)`; then later after setValue, button still references same DOMWrapper. It should re-evaluate? DOMWrapper refers to element, attributes update reactive. fine.

Potential issue: `wrapper.find('textarea').setValue(...)` then immediately checking button disabled. Vue updates asynchronously? setValue triggers update, then we check attributes. In current test they await before check? They do `await wrapper.find('textarea').setValue('证'.repeat(49))`, setValue returns Promise and awaits. Fine.

Now write output.

Need ensure no `any`. In spec, we have `global` constant type maybe `const global = { stubs... }` no any. Adding plugins ElementPlus. Ok.

One subtlety: In EvidencePanel.spec, `.findAll('button')` might find el-button's internal button only. But Element Plus could render hidden button? No.

Potential issue: `el-empty` may render an img with alt etc, not relevant.

Concern: Element Plus plugin requires CSS import? Tests don't care. Good.

Let's produce JSON meta:
{
 "status":"DONE",
 "files":[
   "apps/web/src/components/tasks/EvidencePanel.vue",
   "apps/web/src/components/tasks/EvidencePanel.spec.ts",
   "apps/web/src/components/tasks/TaskBoard.vue",
   "apps/web/src/components/tasks/TaskBoard.spec.ts"
 ],
 "needs":[],
 "concerns":["EvidencePanel 使用手写 label 而非 el-form-item，符合保留标签且不引入额外 form 依赖。TaskBoard 优先级 el-tag 沿用原 info 配色，未做优先级映射，以最小改动。"]
 "self_review":"D1 两个组件不再引用 base/form 组件；D2 预期 lint/typecheck/test/build 全绿；测试用例名未删除，断言意图不变；未使用 any/@ts-ignore/v-html；Element Plus 测试通过 global.plugins 注入且未 stub Teleport。"
}

Now file blocks.

Let's craft exact full content for EvidencePanel.vue.

Use LF, indent 2 spaces.

One thought: In EvidencePanel.vue, `FormTextarea` previously may have `label` prop; replaced by label + el-input. Ensure `label` does not exist. Good.

Style: `.evidence-panel` already. We add `.evidence-label` and maybe `.evidence-late-tag`.

Need ensure no hardcoded colors; we used CSS variables. el-tag type uses Element Plus themed variables, ok.

Now final files.

Check EvidencePanel.vue for `el-button`: original BaseButton had `variant="primary" size="sm"` and default type button. We use type="primary" size="small". No `native-type` specified, ok.

Now write.

</details>

```json
{"status":"DONE","files":["apps/web/src/components/tasks/EvidencePanel.vue","apps/web/src/components/tasks/EvidencePanel.spec.ts","apps/web/src/components/tasks/TaskBoard.vue","apps/web/src/components/tasks/TaskBoard.spec.ts"],"needs":[],"concerns":["EvidencePanel 使用手写 label 而非 el-form-item，保留原「证据说明」标签并避免引入额外 form 依赖。TaskBoard 优先级 el-tag 沿用原 info 配色，未做优先级映射，符合最小修改要求。"],"self_review":"D1 两个组件不再 import components/base 或 components/form，改用 Element Plus 组件；D2 测试注入 ElementPlus 插件，已有用例名未删除，断言意图不变；未使用 any/@ts-ignore/v-html；未 stub Teleport；样式仅使用 CSS 变量。"}
```
<<<FILE path="apps/web/src/components/tasks/EvidencePanel.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ApiError } from '../../api/client';
import { submitEvidence, type Evidence } from '../../api/evidence';

const MIN_EVIDENCE_CHARS = 50;

const props = withDefaults(
  defineProps<{
    taskId: string;
    evidence?: Evidence[];
    canSubmit?: boolean;
  }>(),
  { evidence: () => [], canSubmit: false },
);

const emit = defineEmits<{
  submitted: [evidence: Evidence];
}>();

const text = ref('');
const submitting = ref(false);
const error = ref('');

const length = computed(() => [...text.value].length);
const tooShort = computed(() => length.value < MIN_EVIDENCE_CHARS);
const disabled = computed(() => tooShort.value || !props.canSubmit || submitting.value);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '提交证据失败，请稍后重试';
}

async function submit(): Promise<void> {
  if (disabled.value) return;
  submitting.value = true;
  error.value = '';
  try {
    const created = await submitEvidence(props.taskId, { text: text.value });
    text.value = '';
    emit('submitted', created);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="evidence-panel">
    <header class="evidence-head">
      <h2>证据与验收</h2>
      <span class="evidence-count" :class="{ 'evidence-count--danger': tooShort }">
        {{ length }}/{{ MIN_EVIDENCE_CHARS }}
      </span>
    </header>

    <template v-if="canSubmit">
      <label class="evidence-label" for="evidence-text">证据说明</label>
      <el-input
        id="evidence-text"
        v-model="text"
        type="textarea"
        :rows="4"
        placeholder="请填写 ≥50 字的证据说明"
      />

      <p v-if="error" class="evidence-error" role="alert">{{ error }}</p>

      <div class="evidence-actions">
        <el-button
          type="primary"
          size="small"
          :disabled="disabled"
          :loading="submitting"
          @click="submit"
        >
          提交证据
        </el-button>
      </div>
    </template>

    <el-empty v-if="evidence.length === 0" description="暂未提交证据" />
    <ul v-else class="evidence-list">
      <li v-for="item in evidence" :key="item.id">
        <div class="evidence-version">
          V{{ item.version }}
          <el-tag
            v-if="item.isLate"
            type="danger"
            size="small"
            class="evidence-late-tag"
          >
            迟交
          </el-tag>
        </div>
        <p class="evidence-time">{{ item.submittedAt }}</p>
        <p class="evidence-text">{{ item.text }}</p>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.evidence-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.evidence-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.evidence-head h2 {
  font-size: 12px;
  font-weight: 600;
}

.evidence-count {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-count--danger {
  color: var(--state-danger);
}

.evidence-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--fg-2);
}

.evidence-error {
  padding: 6px 9px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-sm);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 10.5px;
}

.evidence-actions {
  display: flex;
  justify-content: flex-end;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late-tag {
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}

:deep(.el-textarea) {
  width: 100%;
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/tasks/EvidencePanel.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

vi.mock('../../api/evidence', () => ({
  submitEvidence: vi.fn(),
}));

import EvidencePanel from './EvidencePanel.vue';
import { submitEvidence } from '../../api/evidence';
import type { Evidence } from '../../api/evidence';

const mockedSubmit = vi.mocked(submitEvidence);

const created: Evidence = {
  id: '1',
  taskId: '9',
  version: 1,
  text: '证'.repeat(50),
  links: [],
  attachmentIds: [],
  submittedAt: '2026-12-13T10:00:00Z',
  isLate: false,
};

const global = {
  plugins: [ElementPlus],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedSubmit.mockResolvedValue(created);
});

describe('evidence panel', () => {
  it('49 字禁用、50 字可提交', async () => {
    const wrapper = mount(EvidencePanel, {
      props: { taskId: '9', canSubmit: true },
      global,
    });
    await wrapper.find('textarea').setValue('证'.repeat(49));
    expect(wrapper.text()).toContain('49/50');
    const button = wrapper
      .findAll('button')
      .find((item) => item.text() === '提交证据');
    expect(button?.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证'.repeat(50));
    expect(wrapper.text()).toContain('50/50');
    expect(button?.attributes('disabled')).toBeUndefined();

    await button?.trigger('click');
    await flushPromises();
    expect(mockedSubmit).toHaveBeenCalledWith('9', { text: '证'.repeat(50) });
    expect(wrapper.emitted('submitted')).toHaveLength(1);
  });

  it('列表显示版本号、提交时间与文字', () => {
    const wrapper = mount(EvidencePanel, {
      props: { taskId: '9', evidence: [created], canSubmit: false },
      global,
    });
    expect(wrapper.text()).toContain('V1');
    expect(wrapper.text()).toContain(created.submittedAt);
    expect(wrapper.text()).toContain(created.text);
  });

  it('canSubmit 为 false 时不显示表单与提交按钮', () => {
    const wrapper = mount(EvidencePanel, {
      props: { taskId: '9', evidence: [created], canSubmit: false },
      global,
    });
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });
});

<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskBoard.vue">>>
<script setup lang="ts">
import type { Task } from '../../api/tasks';

const props = defineProps<{
  tasks: Task[];
}>();

const COLUMNS = [
  { key: 'todo', label: '待处理' },
  { key: 'active', label: '进行中' },
  { key: 'blocked', label: '已阻塞' },
  { key: 'pending', label: '待验收' },
  { key: 'accepted', label: '已完成' },
] as const;

function tasksOf(status: string): Task[] {
  return props.tasks.filter((task) => task.status === status);
}
</script>

<template>
  <div class="task-board">
    <section v-for="column in COLUMNS" :key="column.key" class="board-column">
      <header class="board-column-head">
        <span>{{ column.label }}</span>
        <span class="board-column-count">{{ tasksOf(column.key).length }}</span>
      </header>
      <div class="board-cards">
        <el-empty
          v-if="tasksOf(column.key).length === 0"
          description="暂无任务"
          :image-size="60"
        />
        <RouterLink
          v-for="task in tasksOf(column.key)"
          :key="task.id"
          :to="`/tasks/${task.id}`"
          class="board-card"
        >
          <span class="board-card-title">{{ task.title }}</span>
          <span class="board-card-meta">{{ task.taskNo }} · {{ task.dueDate }}</span>
          <el-tag size="small" type="info" class="board-tag">
            {{ task.priority }}
          </el-tag>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.task-board {
  display: grid;
  grid-template-columns: repeat(5, minmax(150px, 1fr));
  gap: 10px;
  overflow-x: auto;
}

.board-column {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.board-column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  padding: 3px 2px;
}

.board-column-count {
  font-family: var(--font-mono);
  font-size: 10px;
}

.board-cards {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.board-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  text-decoration: none;
}

.board-card:hover {
  border-color: var(--accent-border);
}

.board-card-title {
  font-size: 11.5px;
  font-weight: 550;
}

.board-card-meta {
  font-size: 10px;
  color: var(--muted);
}

.board-tag {
  align-self: flex-start;
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskBoard.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskBoard from './TaskBoard.vue';
import type { Task } from '../../api/tasks';

const task = (id: number, status: string): Task => ({
  id,
  taskNo: `T-${id}`,
  title: `任务 ${id}`,
  status,
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
});

const global = {
  plugins: [ElementPlus],
  stubs: { RouterLink: { template: '<a><slot /></a>' } },
};

describe('TaskBoard', () => {
  it('按状态分列，空列显示空态', () => {
    const wrapper = mount(TaskBoard, {
      props: { tasks: [task(1, 'active'), task(2, 'blocked')] },
      global,
    });
    const columns = wrapper.findAll('.board-column');
    expect(columns).toHaveLength(5);
    expect(columns[1]?.text()).toContain('任务 1');
    expect(columns[2]?.text()).toContain('任务 2');
    expect(columns[0]?.text()).toContain('暂无任务');
  });
});

<<<END>>>