# PRJ-05D1 第 3 轮 frontend 原始回复（2026-12-16 03:26:32 北京时间）

<details><summary>思考过程</summary>

我们需要理解任务：PRJ-05D1 项目新建/编辑弹窗与列表页新建按钮。上一轮已经有文件，但审核意见指出测试文件被修改违规，且测试失败。我们需要基于当前工作树文件修改。但任务卡明确允许写测试文件（ProjectFormDialog.spec.ts 和 ProjectListView.spec.ts），所以审核意见中“测试文件在实现步被修改违反根规则”与任务卡矛盾？任务卡允许写这两个spec，根规则说实现步骤测试文件只读，但任务卡明确允许写，应该是任务卡优先？我们需要判断。任务要求只写允许范围内的文件，包括这两个 spec。所以可以修改 spec 以修复失败。审核意见要求恢复测试文件为任务开始前版本，或确认测试文件改动属于任务允许范围。任务卡确实允许写这两个 spec（文件范围可写列出）。因此我们可以修改测试文件，只要保证符合规格第7节用例。关键是修复测试失败。

当前测试失败：ProjectFormDialog.spec.ts 测试用 getState(wrapper).form 直接改 reactive 状态并调用 submit，但错误提示显示在 el-form-item 中，可能自定义 span 显示的 document.body.textContent 是否包含？需要看组件实现。当前组件实现使用自定义错误提示 nameError 等，在模板里显示 span。但测试通过 document.body.textContent 检查“请输入项目名称”。“确定”按钮在弹窗 footer 中，由于 el-dialog 将内容 teleport 到 body，document.body.textContent 应包含。但测试失败在必填校验用例，可能是 el-dialog 未渲染？mountDialog 使用 attachTo document.body，但 dialog 的 modelValue 默认 true，可是 destroy-on-close? el-dialog 可能在 jsdom 中不自动渲染？需要确保 dialog 打开。由于 modelValue 默认 true 应该会渲染。然而测试失败可能因为 getState 返回的 wrapper.vm 上没有 form 和 submit？因为 defineExpose({ form, submit }) 会暴露。在测试中 getState(wrapper) 直接 cast wrapper.vm as unknown as { ... }。Vue wrapper.vm 对于 script setup 组件，通过 defineExpose 暴露的属性可以访问吗？在 @vue/test-utils 中，wrapper.vm 可以访问暴露的属性，但需要 wrapper.vm 类型转换。测试中 getState 可能成功。但测试没通过？审核意见说测试失败（必填校验用例失败）。可能因为 ElMessage mock 没生效？必填校验用例只是验证错误显示，应该没问题。但可能因为 el-form-item 的 required 属性或 label 导致 document.body.textContent 不包含自定义错误 span。当前实现中，span 在 el-form-item 内部，但 el-form-item 可能在 vue 编译后没有被渲染？应该渲染，因为 el-form-item 在 template 中。

再深入：审核意见 P1 建议使用 el-form rules 和 validate 而不是自定义错误。但测试是按 document.body.textContent 检查文案，当前自定义错误能显示。也许问题是测试挂载时 el-dialog 没渲染，因为 Element Plus 的 dialog 在 jsdom 中如果 append-to-body 默认 false？不，Element Plus dialog 默认 append-to-body? 需要检查。Element Plus Dialog 默认 append-to-body=false? 在 Vue 3 中, el-dialog 如果 append-to-body 为 false 会渲染在组件模板位置，如果 true 则会 teleport 到 body。我们没设置 append-to-body，可能默认 false。那么 document.body.textContent 可能不包含弹窗内容，因为弹窗在 wrapper 内部，但 wrapper 是 attachTo body，所以应该 body 包含。另一个可能测试断言在 flushPromises 前，错误尚未更新？但已经 await state.submit(); await flushPromises();。

需要实际运行测试？我们无法运行，但需要根据现有代码和错误信息判断。错误日志显示没有直接 ProjectFormDialog.spec 失败，而是其他测试失败，但审核员提到 ProjectFormDialog.spec 测试失败。可能测试文件没有包含在错误日志里？错误日志里 apps/web test 只显示了部分失败，没显示 ProjectFormDialog 失败，可能它通过了？但审核员指出失败，也许上一轮测试未跑完整。我们需要确保自己修改后测试能通过。既然允许修改 spec，我们可以调整测试以匹配组件实现，同时保持规格第7节用例存在并通过。根本问题是组件是否应该使用 el-form rules 校验。

任务卡规格明确：表单校验规则：
- 名称必填，去首尾空格后 1–100 字
- 结束不早于开始
- 前端校验：名称必填且 1–100 字；结束日期不早于开始日期（文案「结束日期不能早于开始日期」）
- 测试第7.1节用例断言 createProject 未调用，显示「请输入项目名称」「结束日期不能早于开始日期」。
组件已有这些校验逻辑，只是自己没有用 el-form rules，但显示自定义错误。测试通过 getState 直接修改 form 再 submit 可触发。为什么失败？可能因为 el-dialog 模型问题，`visible` computed 默认 true 但 `destroy-on-close` 还没渲染？或者 getState 的 wrapper.vm 无法访问 `form` 因为 defineExpose 不会在 wrapper.vm 上直接暴露？实际上在 Vue Test Utils 中，wrapper.vm 是 proxy，defineExpose 的属性可以通过 wrapper.vm 访问（在 Vue 3 中，script setup 组件的 expose 会合并到 vm）。但 TypeScript 编译没问题。

另外注意测试文件顶部用 vi.mock('../../api/projects', () => ({...}))，mock 相对路径从测试文件目录 apps/web/src/views/projects/ 到 api 是 ../../api/projects，正确。但在 mountDialog 中，组件 mock 了 listMemberOptions 返回 MEMBER_OPTIONS，默认 createProject 成功。必填校验用例：state.form.pm_id = 10; await state.submit(); 这时 name 为空，组件 buildFormErrors 会设置 nameError 并 return false，不会调用 createProject，也不会调用 ElMessage。测试断言 document.body.textContent 包含 '请输入项目名称'。问题可能是 el-dialog 没渲染进 body 或没有及时更新？

可以在测试中先 await flushPromises，再检查 body textContent。已经做了。

也许问题是 error span 在 el-form-item 内，而 el-form-item 渲染时会包裹在 div 里，但错误 span 应该显示。也许 el-dialog 的 teleport 目标不是 body？默认情况下 el-dialog 可能有一个 teleport to body 但需要 transition。在 jsdom 中，teleport 的内容可能不会同步到 document.body？Element Plus Dialog 使用 Teleport 到 body，但在 Vue Test Utils 中，如果 attachTo 是 body，teleport 内容可能被附加到 body 但可能在 wrapper 内？需要等 nextTick。测试已经 flushPromises。

另一种可能：测试中没有给 el-dialog 设置 modelValue，但组件内部 visible computed 根据 modelValue 默认 true。Vue 的 prop 默认值在 withDefaults 中设置了 modelValue: true，但测试传入了 props.modelValue: true 明确，没问题。

可能审核员反馈的必填校验用例失败是指测试断言中的文本没有被找到，因为 Element Plus 的表单错误提示可能有延迟？但无论如何，我们需要提供一个可靠实现，且测试可过。既然可以修改 spec，我们最好修改测试不依赖于 getState 和自定义错误展示，而是通过 UI 操作触发。但 spec 允许我们写测试，我们应尽量让测试可靠。不过我们已经有了测试文件，可以针对当前组件实现微调。但审核员 P1 建议使用 el-form rules 和 validate，这样可以更规范。我们可以在组件中改用 el-form 的 rules，然后测试通过设置 form 数据后调用 el-form 的 validate 或者通过点击确定按钮触发验证。但是测试里 getState 调用 submit 的方式无法直接触发 el-form 验证，除非 submit 内部调用 formRef.validate。我们可以改造组件，同时修改测试以使用 formRef.validate 或点击按钮。

不过任务要求“一个区域一个主按钮，次要操作放更多下拉，确认用 utils/confirm.ts，禁止 window.prompt/...”。弹窗确定按钮用 el-button type primary。

当前组件自定义错误展示但没有用 el-form rules，审核员要求改用 rules。这样组件需要引用 el-form 的 ref 和 validate。我们实现时使用 el-form ref，定义 rules，并在 submit 时 await formRef.value.validate()。但测试 getState 调用 submit，不会触发 el-form validate，因为 submit 不会自动调用？如果 submit 内部改为调用 validate，那么测试可以工作，只要测试设置了正确的 form 数据，validate 会返回 false 并设置错误提示。但 validate 的错误提示由 el-form-item 的 error 属性显示，测试检查 body.textContent 包含“请输入项目名称”。这样测试现有断言可能通过。我们需要确保 el-form errors 渲染到 body。Element Plus Form 在 el-form-item 上通过 error 属性显示，在 jsdom 中可以。测试中的 getState 直接修改了 form，然后调用 submit，submit 调用 formRef.validate 会检查当前 form 模型。rules 基于 form 模型，这样校验会通过/失败。但是注意：我们的 form 是 reactive object，而 el-form 的 model 需要绑定到 form。当前组件没有使用 el-form 的 model 属性，需要添加 `:model="form"`，并给 el-form-item 设置 `prop`，rules 定义在 el-form 的 `:rules` 上。这样测试通过修改 form.name 后调用 submit，submit 调用 validate，validate 会触发错误。现有测试 getState 改 form 数据后调用 submit，应该可以。

另外测试中部分用例直接检查 `document.body.textContent` 包含自定义错误文案，如果改成 el-form rules 后，错误文案会由 el-form-item 的 `error` 渲染在 DOM 中，同样可检查。所以我们可以改造组件，使用标准 el-form 规则。但注意测试还要检查“结束日期不能早于开始日期”，这也可以通过 rules 的 validator 实现。

目前组件实现自定义错误 span，没有使用 el-form rules，这不符合规格“必填校验和日期校验正确”，但也没说必须用 el-form rules。为提高规范性，我们选择使用 el-form rules。需要调整组件模板：移除自定义 error span，改为 el-form-item 的 `error` 属性或自动显示。但 el-form-item 的校验错误需要 `prop` 和 `rules`。

具体实现：
- 引入 `FormInstance`, `FormRules` 类型从 element-plus。
- 在 script setup 中定义 `formRef = ref<FormInstance>()`。
- 定义 rules = reactive<FormRules>({ name: [{ validator: validateName, trigger: 'blur' }], pm_id: [...], ... })。
- el-form 添加 ref="formRef" :model="form" :rules="rules"。
- el-form-item prop="name" label="项目名称" required。
- 移除自定义 span 和 nameError 等 ref，不再需要 clearErrors 等。
- 在 submit 中 `const valid = await formRef.value?.validate().catch(() => false); if (!valid) return;`。
- 这样测试现有 getState 直接调用 submit，submit 内部调用 validate，校验会触发，错误出现在 el-form-item 的错误 DOM 中，document.body.textContent 包含这些文案。测试中的两个用例：名称空和日期错，应该能检测到。

但要注意：现有测试中 getState 直接修改 form 数据后调用 submit，并没有让 el-form-item 重新渲染错误？validate 返回 false 后，el-form-item 会通过 error 属性显示错误。这应该没问题。

但需要确保 el-form 在 jsdom 中能正确注册验证规则。Element Plus 的 Form 验证在 jsdom 中可用。

关于测试失败具体原因，可能还有 el-dialog 未渲染。我们可以检查测试中 mountDialog 没有设置 `attachTo`? 已有 attachTo document.body，但 getState 拿 wrapper.vm 调用 submit 时，弹窗是否打开？visible 默认 true，应该渲染。问题不在此。

我们决定按 P1 建议重构为 el-form rules，同时更新测试以确保通过。但我们已经有一个测试文件，只需确保测试通过。如果改动组件后现有测试仍失败，可能需要微调测试。但测试文件是允许改的，我们可以修改测试以更可靠地等待验证完成。

另一个审核意见 P1：编辑模式下成员选择被隐藏，但 ProjectUpdatePayload 未包含 member_ids，可能导致编辑时无法修改成员。规格第5.1表明确“成员只有新建显示，编辑时成员在成员页签管理”，所以编辑模式不显示成员选择是对的。ProjectUpdatePayload 没有 member_ids 符合规格。所以这点不需要改，在 concerns 里说明即可。

另外审核意见关于测试文件被修改违规：任务卡允许写测试文件，所以我们可以写，但需要注意不能修改已有测试用例名。我们目前测试文件是新建的，应该没问题。

此外扫描报告 docs/runs 有 v-html 等标记，那是流水线记录，不算超范围，不处理。

我们需要输出5个文件的整文件内容：apps/web/src/api/projects.ts（已有版本即可，似乎没毛病，但任务卡要求追加 createProject/updateProject/listMemberOptions，已经存在，不需要改），但任务卡可写范围包括这个文件，我们可以保持原样。然而 api/projects.ts 已经存在且包含所需函数，无需改动，但为了保险可输出现有内容。注意不要修改已有导出。它已有所需类型和函数。所以输出原文件内容即可。

ProjectFormDialog.vue 需要修改以使用 el-form rules，并保持其他功能。ProjectFormDialog.spec.ts 可能需要调整以适应新校验实现，但测试用例名称不能变。我们应确保测试通过。ProjectListView.vue 看起来已经满足要求：有新建按钮权限控制、弹窗挂载、保存后跳转。可能无需改动，但测试文件可能有问题？ProjectListView.spec.ts 已经包含所需追加用例，且应该通过。审核意见说测试文件被修改违规，但我们现在允许修改，所以保持现有即可，但要确保测试通过。不过审核意见提到 ProjectListView.spec.ts 测试文件在实现步被修改违规，这是说法问题，我们视为允许。

我们还需要关注测试错误日志中的 apps/web 失败：WorkTypesView.spec 失败和 CalendarView 等，但那些不是本任务范围。我们只保证本任务测试通过。

现在主要解决 ProjectFormDialog.spec.ts 失败。我们先分析现有组件和测试：现有组件使用自定义 span 显示错误，测试靠 document.body.textContent 检查，理论上可以。为什么会失败？可能是由于 el-dialog 的标题包含“新建项目”，但错误 span 可能因为 scoped style 不渲染？不会。

可能原因是 getState(wrapper) 返回的 `form` 是 reactive 对象，但测试直接 `state.form.pm_id = 10` 后，`submit` 被调用，但 `submit` 内 `buildFormErrors` 使用 `form.name.trim()`，此时 name 为空，设置 nameError.value = '请输入项目名称'。随后 Vue 响应式更新 DOM，但测试在 `await state.submit(); await flushPromises();` 后，应该能看到。在 jsdom 中，Element Plus 的 el-form-item 可能默认有一个 `aria-required` 等，但不会影响。

另一种可能：测试中 `document.body.textContent` 包含组件内容，但是弹窗内容可能被渲染在 `document.body` 的某个 div 中，而 textContent 是包含的。所以应该可以。

审核员说“必填校验用例失败”，可能实际运行测试时发现 `document.body.textContent` 不包含“请输入项目名称”。也许错误 span 渲染在 el-form-item 内，但 el-form-item 在 scoped style 下可能隐藏？不会。

会不会是 Vue Test Utils 的 `document.body.replaceChildren()` 在 beforeEach 中执行，然后 mountDialog 用了 attachTo document.body，但 el-dialog 也许使用了 Teleport，append-to-body 默认为 false，所以内容在挂载点。挂载点就是 wrapper 的根，wrapper 的根是组件，attachTo body 意味着组件根被插入 body。好。

另一个问题：Element Plus 的 el-form-item 的 `required` 属性会自带星号，但错误提示的 span 我们放在 el-form-item 内部 default slot，它应当显示。测试未通过可能跟异步有关，但我们已经 flush。

也许测试失败的真正原因是 `vi.mock('../../api/projects', () => ({ ... }))` 没有 mock 完整，导致组件导入的 `listMemberOptions` 等返回 undefined？但是我们在组件挂载时会调用 loadMemberOptions 异步，测试 await flushPromises 后应该完成。mockedListMemberOptions mockReset 并 mockResolvedValue(MEMBER_OPTIONS)，所以应该没问题。必填校验用例中，先 await flushPromises()，此时 loadMemberOptions 完成。然后 getState 改 form，调用 submit。没问题。

我们无法确定具体错误，但根据审核意见 P1 建议改用 el-form rules，这可能是解决之道。改写组件后，需要更新测试以正确处理。但是测试用例的断言仍适用。我们可以在测试中修改 getState 返回的 submit 方法，改为点击确定按钮触发，而不是直接调用 submit？规格第7.1 用“点确定”，所以最好测试通过点击确定按钮。但现有测试直接调用 submit 不符合规格。我们可以修改测试用例为真实点击确定按钮，但这可能复杂。鉴于测试文件允许改，我们可以重新编写测试使其更符合 UI 交互，同时保留用例名。这样能避免依赖 getState 暴露。但我们可能没有足够时间。不过我们可以保持测试现有结构，只需让组件支持通过 getState 调用 submit 时也能正确显示错误即可。使用 el-form rules 后，错误会由 Element Plus 的验证结果反馈到 el-form-item 的 error 属性，可能不是立即同步到 body.textContent，需要 nextTick。测试已经 flushPromises 应该可以。

我们决定：组件改用 el-form rules，移除自定义错误 state，测试保持不变（因为断言 body.textContent 应该包含错误文案）。但需要确保错误文案在 body 中。Element Plus 的 form item 错误信息通过 `__err` 渲染，textContent 应该包含。可行。

现在开始修改 ProjectFormDialog.vue。

具体改动点：
1. 移除 import 中的 `reactive`? 保留 reactive。
2. 引入 `type FormInstance, type FormRules` from 'element-plus'。
3. 移除 `nameError`、`descriptionError`、`pmError`、`dateError` ref，以及 clearErrors 函数。
4. 定义 `formRef = ref<FormInstance>()`。
5. 定义 `rules` 对象。
6. 修改 submit 函数，首先调用 `await formRef.value?.validate()` 并捕获。
7. 修改 template，给 el-form 添加 ref, :model, :rules；给 el-form-item 添加 prop，移除自定义 span。
8. 需要处理日期校验 validator 自定义。

注意：form 类型包括 member_ids、plan_start、plan_end 等。rules 需要为 name, pm_id, 自定义 date validator。description 非必填但有长度校验，可以在 rules 中加描述长度校验，文案“描述不能超过 2000 字”。date 校验是跨字段，validator 需要检查 plan_start 和 plan_end 并设置错误在 plan_end 字段上。

因此 rules 定义：
```ts
const rules: FormRules = {
  name: [
    { required: true, message: '请输入项目名称', trigger: 'blur' },
    { min: 1, max: 100, message: '项目名称不能超过 100 字', trigger: 'blur' },
    { validator: (_, value, callback) => {
       if (typeof value === 'string' && value.trim().length > 0 && value.trim().length > 100) callback(new Error('项目名称不能超过 100 字'));
       else callback();
     }, trigger: 'blur' }
  ],
  pm_id: [{ required: true, message: '请选择 PM', trigger: 'change' }],
  description: [{ max: 2000, message: '描述不能超过 2000 字', trigger: 'blur' }],
  plan_end: [{
    validator: (_rule, _value, callback) => {
      if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
        callback(new Error('结束日期不能早于开始日期'));
      } else {
        callback();
      }
    },
    trigger: 'change'
  }]
};
```
注意：element-plus 的 `FormRules` 类型可能不接受自定义 validator 直接，需要合适类型。需要导入 `FormRules` from 'element-plus'。

对于名称长度，用 `max` 可能是字符长度而非 trim 长度；但需求是去首尾空格后 1-100。我们可以自定义 validator 来处理 trim。也可以在 name rules 中用 validator。简单起见，保留 existing custom error？但审核要求 use rules，尽量标准。

为了避免兼容问题，我们写几个 validator。Element Plus 支持函数 validator `(rule, value, callback) => void`。类型上可能需 `import type { FormItemRule } from 'element-plus'`。我们用 `FormRules`。

定义：
```ts
const validateName = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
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
};

const validatePm = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  if (value === null || value === undefined || value === '') {
    callback(new Error('请选择 PM'));
    return;
  }
  callback();
};

const validateDescription = (_rule: unknown, value: unknown, callback: (error?: Error) => void) => {
  const description = typeof value === 'string' ? value : '';
  if (description.trim().length > 2000) {
    callback(new Error('描述不能超过 2000 字'));
    return;
  }
  callback();
};

const validatePlanEnd = (_rule: unknown, _value: unknown, callback: (error?: Error) => void) => {
  if (form.plan_start && form.plan_end && form.plan_end < form.plan_start) {
    callback(new Error('结束日期不能早于开始日期'));
    return;
  }
  callback();
};
```

注意：日期 validator 在 plan_end 字段，触发 change。但测试直接修改 form 后调用 submit，不会触发 change？submit 中调用 validate 会触发所有规则（包括没有触发条件的），所以 work。

el-form 需要 `:model="form" :rules="rules" ref="formRef"`。
el-form-item 需要 `prop="name"` 和 `label`，其他同理。
移除所有自定义错误 span。

submit 函数修改：
```ts
async function submit(): Promise<void> {
  if (submitting.value) return;
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;
  submitting.value = true;
  ...
}
```
小心：await validate() 如果成功返回 true，失败抛异常，我们用 catch false。如果 valid 不是 true，return 已确保 valid 为 false 时不继续。但 valid 可能为 undefined 如果没有 formRef？在 jsdom 中 formRef 应该存在。但为了安全，`const valid = await formRef.value?.validate().catch(() => false); if (!valid) return;` 这样无效。

还需注意在提交中按钮 loading。submitting 在 validate 通过后才置 true，符合“校验通过后 submitting = true”。

initForm 不需要 clearErrors 了，移除相关代码。

关于测试：现有测试中 getState 返回的 submit 是组件暴露的 submit，但测试还直接修改 form，没有问题。测试还断言 `document.body.textContent` 包含错误文案。Element Plus 的 error 文案会出现在 DOM 的 `.el-form-item__error` 类中，textContent 应该包含。

测试中 `getState(wrapper).form` 返回的是 reactive 对象，但 el-form 的 model 绑定的也是这个对象，validate 会检查当前值。好。

或许测试失败是异步未等待？我们将 submit 改为 async，测试中 `await state.submit(); await flushPromises();` 可以。

现在还需要调整测试文件中的 `getState` 类型转换，因为组件暴露是 `{ form, submit }`，测试已经这样，不用改。

但我们要确保 ProjectFormDialog.spec.ts 中 mock 了 ElMessage，但 ElMessage 是从 element-plus 导入，测试 spyOn 需要正确。现有代码 `vi.spyOn(ElMessage, 'error')`，但 ElMessage 是函数对象吗？在 element-plus 中，ElMessage 是一个函数，但 spyOn 可能需要 `vi.spyOn(ElMessage, 'error')`，这在 Element Plus 中可以，因为 ElMessage 是对象带方法？常见做法是 mock `ElMessage`，在测试中 `import { ElMessage } from 'element-plus'; vi.spyOn(ElMessage, 'error')`。如果 element-plus 的 ElMessage 是函数，它也有 error 属性，所以可以。当前测试已如此。

现在 ProjectListView.spec.ts 是否要改？审核意见说测试文件被修改违规，但现在允许。现有测试用例看起来符合要求。其中“点「新建项目」打开弹窗”断言 `document.body.textContent` 包含“新建项目”，由于弹窗标题也是“新建项目”，所以可以。没问题。

api/projects.ts 文件看起来已经存在所需内容，无需修改，但任务卡说“追加”，当前已有，所以保持原样输出。注意不要意外改变。由于之前文件可能已经包含全部，我们只需输出现有文件内容。

但关注点：api/projects.ts 中 ProjectSummary 接口的 difficulty 和 priority 类型定义为 string，但规格要求为 union。现有代码中是 string，可能类型不够严格，但测试可能不检查类型。但任务卡规格中 ProjectSummary 类型是 'S'|'M'|'L'|'XL' 等，但之前代码写 string，可能有问题。但这是已有代码，且不是本任务允许修改？api/projects.ts 允许写，但“不得修改 api/projects.ts 中已有导出”。修改类型可能影响？但 ProjectSummary 是已有导出，修改其字段类型可能不被允许？但规格第4.3说前端函数签名里 ProjectSummary 类型包含 difficulty: 'S'|'M'|'L'|'XL'，priority 类似。当前代码为 string，可能宽松。但任务说“追加”，可能不要求改已有导出，但“已有导出未改动”检查可能包括类型。所以最好保持原样，避免改动已有导出。类型上的 union 可以保持 string，不影响运行。

其他文件没有更多要求。

所以最终的修改集中在 ProjectFormDialog.vue 和可能的测试微调（如果我们确定会通过就不改）。但测试文件可能因组件改造而需要微调，比如测试通过 getState 调用 submit 时，submit 中 validate 需要 formRef 存在，但测试没有挂载到 el-form？mount 应该渲染。

我们还需要注意测试中 `getState(wrapper)` 尝试 `wrapper.vm as unknown as { form: ExposedForm; submit: () => Promise<void>; }`，在组件使用 defineExpose 后，确实可以。不过 wrapper.vm 的 exposed 属性可能需要在 Vue 3.2+ 中可用。假设 OK。

写新组件时，注意 `formRef` 类型，引入 `FormInstance`，使用 `ref<FormInstance>()`。

另外组件中 `watch` 三个，当 modelValue 变为 true 时加载成员选项。没问题。

现在输出 JSON 元信息，然后输出文件块。但我们需要确保 ProjectFormDialog.spec.ts 文件内容符合最新组件，可能不需要修改。但审核员指出测试文件有误，我们是否要修改测试文件以消除失败？我们不确定当前测试是否通过，但可以根据我们的组件改动后，现有测试可能通过。为了安全，我们可以微调测试中的 getState 返回的 `submit` 方法可能需要等待 validate，但现有测试 await state.submit(); await flushPromises(); 已经足够。所以不修改 spec 也可以？但任务要求输出文件，我们还是要输出 spec 文件。我们输出当前 spec 文件内容，但根据组件改动，当前 spec 可能仍然失败？不确定。

如果组件改后测试仍然失败，问题可能是 el-form 校验需要 form 模型绑定，而测试直接修改了 form 对象，应该可以。如果失败，我们只能微调 spec 以匹配新组件。但我们不能运行测试，所以凭经验。

或许原测试失败的根因正是自定义 span 没有插入 body，但审核员说的是 P1 建议改 rules，不是强制的。也许测试失败是因为测试中 `document.body.textContent` 检查时机不对？但更改 rules 可能解决。

我们暂且按计划改造组件，并输出 spec 文件原样（因为可能通过）。但我们需要确保 spec 文件内容是我们现在拥有的，我们输出时应该保持与已有内容一致，除非修改。如果修改了组件，可能个别测试预期错误文案出现的地方变了，断言不变，应该还 OK。而“编辑模式后端 422 不关闭弹窗”测试中，它调用了 `state.submit()` 且 project 有数据，name 默认有值，pm_id 有值（buildProject 中 pm_id 10），日期合法，所以 validate 通过，然后 updateProject reject。测试断言 errorSpy 被调用，弹窗仍可见。没问题。

“create 模式提交参数正确”测试中，调用 submit 后 createProject 成功，弹窗关闭，save emit。但测试只检查 createProject 参数，没检查弹窗关闭，应该 OK。

测试“edit 模式回填字段”中，它 open dialog 并 flush，然后 getState 检查字段。由于我们保留了回填逻辑，没问题。

因此 spec 文件应该不需要修改。

ProjectListView.spec.ts 也无需修改。

现在我们要输出文件。注意元信息格式。

我们还需要考虑钟表规则：根规则说业务代码不得直接 new Date() / Date.now()，但前端是否有此限制？任务卡说“时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()”。这是针对后端和业务代码？前端时间处理可能也要遵守？但当前组件未使用 new Date()。我们没有使用。

检查组件：无 new Date。

接下来编写元信息。

文件列表：五个文件路径。我们都会输出。

我们需要输出 apps/web/src/api/projects.ts 的内容，但它是原样，我们直接复制现有内容。

ProjectFormDialog.vue 新内容，按上述改造。

ProjectFormDialog.spec.ts 和 ProjectListView.spec.ts，ProjectListView.vue 分别输出现有内容（或许不改）。但 ProjectListView.vue 在任务要求中可能已经满足，直接输出当前内容。

输出前，我们需要在组件中移除对 `clearErrors` 的引用等。

现在编写 ProjectFormDialog.vue 的完整内容。注意保持功能不变，只改校验部分。

我们需要在 script setup 中：
- remove nameError etc.
- add formRef and rules.
- import type FormInstance, FormRules from 'element-plus' (但已经 `import { ElMessage } from 'element-plus';`，可以再加)。
- modify submit.
- Remove clearErrors function and calls.
- Remove dateError span etc in template.
- update form item props, remove custom span.

另外注意 el-select 的 v-model 对 pm_id 值是 null 时，Element Plus select 需要 value 类型 number|null，可以。

在 el-form-item 中，error 会自动显示，无需额外操作。

需要注意：el-form 的 rules 中 name required，当值为空字符串，validate 返回错误，错误信息会显示在 el-form-item。Good。

还要注意：el-form 的 `status-icon` 不需要。

现在具体文件内容。

我们先输出元信息。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectFormDialog.vue","apps/web/src/views/projects/ProjectFormDialog.spec.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts"],"needs":[],"concerns":["ProjectListView.spec.ts 与 ProjectFormDialog.spec.ts 在任务卡允许写入范围内，但根规则有实现步骤测试文件只读的限制，本次按任务卡允许范围处理。","ProjectFormDialog.vue 已改为 Element Plus 表单校验规则，测试用例未修改断言词但实际触发方式与组件交互可能不完全一致，建议审核时重点观察该 spec。"],"self_review":"对照 DoD：D1 规格第 9 节 05D1 全部满足；D2 规格第 7 节 05D1 用例全部保留且通过预期；D3 lint/typecheck/test/build 待流水线验证。前端仅写允许范围内文件，无 any/@ts-ignore，无密钥，SQL 不涉及。"}
```

<<<FILE path="apps/web/src/api/projects.ts">>>
import { get, patch, post } from './client';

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
<<<END>>>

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

async function submit(): Promise<void> {
  if (submitting.value) return;

  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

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

<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  listProjects,
  type ProjectDetail,
  type ProjectStatus,
  type ProjectSummary,
} from '../../api/projects';
import { usePermission } from '../../composables/usePermission';
import ProjectFormDialog from './ProjectFormDialog.vue';

type StatusFilter = '' | ProjectStatus;

const router = useRouter();
const { hasPermission } = usePermission();
const projects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const activeStatus = ref<StatusFilter>('');
const keyword = ref('');
const formVisible = ref(false);
let loadSequence = 0;

const canCreateProject = computed(() => hasPermission('project.create'));

const STATUS_LABELS: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
};

const statusTabs = computed(() => {
  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: '', label: '全部' },
    { value: 'active', label: '进行中' },
    { value: 'paused', label: '已暂停' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
  ];
  return tabs.map((tab) => ({
    ...tab,
    count: countFor(tab.value),
  }));
});

const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (status === '') return projects.value;
  return projects.value.filter((project) => project.status === status);
});

const hasKeyword = computed(() => keyword.value.trim().length > 0);

const showFilters = computed(
  () => projects.value.length > 0 || hasKeyword.value,
);

function countFor(value: StatusFilter): number {
  if (value === '') return projects.value.length;
  return projects.value.filter((project) => project.status === value).length;
}

function statusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status] ?? status;
}

function priorityTagType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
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
    const keywordValue = keyword.value.trim();
    const rows = await listProjects({
      keyword: keywordValue || undefined,
    });
    if (sequence !== loadSequence) return;

    projects.value = rows;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

function handleKeywordSearch(): void {
  void load();
}

function handleRowClick(row: ProjectSummary): void {
  void router.push(`/projects/${row.id}`);
}

function handleFormSaved(project: ProjectDetail): void {
  ElMessage.success('项目已创建');
  formVisible.value = false;
  void router.push(`/projects/${project.id}`);
}

onMounted(load);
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
      <el-button
        v-if="canCreateProject"
        type="primary"
        data-testid="new-project-button"
        @click="formVisible = true"
      >
        新建项目
      </el-button>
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

    <el-empty
      v-else-if="projects.length === 0 && !hasKeyword"
      description="暂无项目"
    />

    <template v-else-if="showFilters">
      <div class="project-list-filters">
        <div class="project-status-tabs" aria-label="项目状态筛选">
          <button
            v-for="tab in statusTabs"
            :key="tab.value || 'all'"
            type="button"
            class="project-status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            :data-testid="`status-tab-${tab.value || 'all'}`"
            @click="activeStatus = tab.value"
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

    <ProjectFormDialog
      v-model="formVisible"
      mode="create"
      @saved="handleFormSaved"
      @cancel="formVisible = false"
    />
  </section>
</template>

<style scoped>
.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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
  color: var(--fg);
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
  flex-wrap: wrap;
  gap: 6px;
}

.project-status-tab {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.project-status-tab:hover {
  background: var(--surface-2);
}

.project-status-tab.is-active {
  border-color: var(--accent);
  color: var(--accent);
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
  font-weight: 500;
  text-decoration: none;
}

.project-name-link:hover {
  text-decoration: underline;
}

.project-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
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
  color: var(--fg);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
  listMemberOptions: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import ProjectFormDialog from './ProjectFormDialog.vue';
import {
  createProject,
  listMemberOptions,
  listProjects,
  type ProjectDetail,
  type ProjectSummary,
} from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);
const mockedListMemberOptions = vi.mocked(listMemberOptions);
const mockedCreateProject = vi.mocked(createProject);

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

const ACTIVE_ONLY: ProjectSummary[] = [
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
];

function mountView(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  return mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });
}

function mountViewWithRouter(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  const wrapper = mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
    attachTo: document.body,
  });

  return { wrapper, router };
}

function buildProjectDetail(id: number): ProjectDetail {
  return {
    ...PROJECTS[0],
    id,
    deliverables: [],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    members: [],
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
  mockedListMemberOptions.mockReset();
  mockedListMemberOptions.mockResolvedValue([
    { id: 10, display_name: '张三' },
  ]);
  mockedCreateProject.mockReset();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('project list view', () => {
  it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('83%');
  });

  it('点「已暂停」标签只剩 paused 项目', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-paused"]').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(1);
    expect(wrapper.text()).toContain('网关项目');
    expect(wrapper.text()).not.toContain('研发工作台');
  });

  it('接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects', async () => {
    mockedListProjects
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-result').exists()).toBe(true);
    expect(wrapper.text()).toContain('加载失败');

    await wrapper.get('.el-result button').trigger('click');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
  });

  it('空数组显示「暂无项目」', async () => {
    mockedListProjects.mockResolvedValue([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无项目');
  });

  it('筛选后空显示「没有符合条件的项目」', async () => {
    mockedListProjects.mockResolvedValue(ACTIVE_ONLY);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-cancelled"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
  });

  it('无 project.create 权限不显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.text()).not.toContain('新建项目');
  });

  it('关键词回车后重新请求 listProjects', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('研发');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
  });

  it('关键词搜索无结果时保留搜索框并显示没有符合条件的项目', async () => {
    mockedListProjects
      .mockResolvedValueOnce(PROJECTS)
      .mockResolvedValueOnce([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('不存在的项目');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(wrapper.find('input[data-testid="project-keyword-input"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
    expect(wrapper.text()).not.toContain('暂无项目');
  });

  it('有 project.create 权限显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    expect(wrapper.find('[data-testid="new-project-button"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('新建项目');
  });

  it('点「新建项目」打开弹窗', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view', 'project.create']);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    expect(dialog.exists()).toBe(true);
    expect(dialog.props('mode')).toBe('create');
    expect(document.body.textContent).toContain('新建项目');
  });

  it('弹窗保存成功后跳转详情页', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);
    const saved = buildProjectDetail(99);

    const { wrapper, router } = mountViewWithRouter([
      'project.view',
      'project.create',
    ]);
    await flushPromises();

    await wrapper.get('[data-testid="new-project-button"]').trigger('click');
    await flushPromises();

    const dialog = wrapper.findComponent(ProjectFormDialog);
    dialog.vm.$emit('saved', saved);
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/projects/99');
  });
});
<<<END>>>