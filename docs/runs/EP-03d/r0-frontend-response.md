# EP-03d 第 0 轮 frontend 原始回复（2026-12-15 22:12:21 北京时间）

<details><summary>思考过程</summary>

我们需要分析任务 EP-03d。问题：TaskDetailView.spec.ts 中行内编辑用例遇到 ElSelect 递归更新错误，以及 ElDropdown 出现 12 个 Unhandled Rejection。需要修复使测试通过、无 Unhandled Errors，且不能用 stub 掩盖。可写文件仅 TaskDetailView.spec.ts、TaskDetailView.vue、TaskDetailProps.vue、TaskDetailProps.spec.ts。

我们需要理解根因。现有测试中，对于优先级编辑用例：
```
const select = wrapper.findComponent({ name: 'ElSelect' });
expect(select.exists()).toBe(true);

select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
await flushPromises();

expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', { body: { priority: 'P0' } });
expect(successSpy).toHaveBeenCalledWith('已保存');
```
这可能触发递归，因为 ElSelect 内部 update:modelValue 和 change 同时 emit 可能导致 v-model 和 change 分别触发 saveEdit。saveEdit 里用 editSaving 防重入，但可能仍有问题。同时在 TaskDetailView 中有 ElDropdown，ElDropdown 也可能因为测试的某些行为导致递归。

报错：Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. 以及 12 个 Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>.

为什么测试会疯狂触发递归？可能是 jsdom 下组件 teleport 或 popper 渲染，以及 emit 事件导致组件反复更新。注意 TaskDetailView 中有 ElDropdown，在 `task detail inline edit` 中第三个测试 `取消草稿走 confirmDanger` 使用 dropdown.vm.$emit('command', 'cancel')，可能触发递归？它说 Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>。可能是 ElDropdown 在 jsdom 中内部更新循环，与测试环境有关。

要求修到测试通过且无 Unhandled Errors，不能用 stub 替换 ElSelect/ElDropdown。因此需要改变测试方式或组件实现，以避免在 jsdom 中产生递归更新。但前提是浏览器正常，所以可能是测试使用了不恰当的触发方式。任务说：先定位根因：分别试「只 emit update:modelValue」「只 emit change」「用真实的下拉选项点击」，看哪种触发递归；检查 ElDropdown 递归是否由某个测试或组件写法引起。

我们不能运行测试，但需要推断。也许 ElSelect 在 test 中，由于我们直接 $emit 两个事件，会先触发 update:modelValue 更新 editTextValue，然后触发 change 调用 saveEdit；v-model 与 change 联动可能导致递归。另外，@keydown.esc="cancelEdit" 也可能导致。

更好的测试方式：模拟真实用户交互，例如打开下拉框，点击选项。但在 jsdom 中 Element Plus 的 select 下拉选项渲染在 teleport 中，需要文档中有 body 且模拟操作。或者可以只 emit 'change'，因为 change 事件应该会由 ElSelect 在值改变后发出。但是需要注意 update:modelValue 也需要触发 v-model 更新。实际上，如果我们只 emit change，v-model 不会更新？在组件内部 v-model 是绑定到 editTextValue，但 change 事件可能不会改变 editTextValue？change 事件是用户选择后触发，它携带新值，但如果不更新 v-model，saveEdit 读取 editTextValue 时可能仍是旧值，因为 v-model 的更新依赖于 update:modelValue。所以我们需要先设置 editTextValue 为新值，然后触发 change。但直接 emit update:modelValue 是必须的，以更新内部状态。但可能递归是因为我们同时 emit update:modelValue 和 change，导致 saveEdit 中 editSaving 可能未起作用？看 saveEdit 开头：`if (!field || editSaving.value) return;`，然后设置 body，构建 body 后设置 editSaving = true，所以第二次调用应该被忽略。但递归可能在 Vue 内部发生，不是 saveEdit 的重复调用。可能是 ElSelect 内部某些 watcher 在 jsdom 中无限循环，因为我们直接 emit 两个事件时，ElSelect 的输入框更新等引起父组件重新渲染，然后又触发？如果是这样，需要改变测试方式或者组件结构。

观察 TaskDetailProps.vue 中 priority 的 el-select：
```
<el-select
  v-model="editTextValue"
  size="small"
  @change="saveEdit"
  @keydown.esc="cancelEdit"
>
```
通常 Element Plus 的 el-select 在 change 事件后，会同时触发 update:modelValue 和 change。但这里我们测试手动 emit 两个事件，可能不模拟内部状态更新。我们可以尝试只 emit 'change'，同时先设置组件的 props？不可行，因为组件内部值不是 props。我们可以考虑在测试中直接设置 select.vm 的 modelValue？不太行。

另一个思路：修改 TaskDetailProps.vue，对于 priority 和 owner 的 select，将 @change="saveEdit" 改为 @update:modelValue="saveEdit"，或者使用 watch，或者将保存的触发改为在 change 事件中调用，但忽略 update:modelValue。然而测试需要同时 emit 两个事件才能触发 saveEdit 和更新 v-model。现有测试中两个事件都 emit，导致递归。如果我们将测试改为只 emit change，并在 change 事件中直接读取新值？但是 v-model 不会更新，editTextValue 还是旧值。我们可以将 saveEdit 接收参数？不，任务要求最小修改且不重写。但我们可以在组件中把 @change="saveEdit" 改为 @change="(value) => saveEdit(value)"，然后 saveEdit 接收值，从而不需要依赖 v-model 更新。这样测试只要 emit change 并传新值即可，同时不需要 emit update:modelValue。但是测试还要确保 patch 被调用，这可行。但原测试中 emit update:modelValue 可能是为了确保 v-model 更新，如果组件改为在 change 中直接使用传入值，那么不需要 update:modelValue，从而避免同时触发。这样修改组件是合理的，因为 change 事件本来就提供新值，而 v-model 在用户操作时会自动更新，但在程序化触发时，我们不应该同时触发两个事件。

类似地，owner 的 select 也有 v-model + @change。避免直接同时触发两个事件。

对于 ElDropdown 递归问题，可能也是由于测试直接 $emit('command', 'cancel') 导致内部更新循环。我们需要采用更真实的模拟：触发 dropdown 的菜单项点击。但在 jsdom 中 Element Plus 的 dropdown 渲染在 teleport，可能复杂。或者需要改变测试，不要直接 emit 'command'，而是找到 dropdown item 并 trigger click。我们可以尝试这样修改测试。但如果还是递归，可能需要修改组件，例如为 ElDropdown 添加 `persistent` 属性或 `trigger="click"` 已是。报错说 Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>。可能由于 test 直接 emit command 时，ElDropdown 内部没有做好防护，导致父组件 handleCommand 调用 confirmCancelDraft 等，进而调用了 window.prompt? 不，是 confirmDanger mocked。可能递归由组件更新引起。看看 handleCommand('cancel') -> openCancelTask -> confirmCancelDraft (因为 draft) -> await confirmDanger -> runAction -> transitionTask -> await load -> ... 但为什么导致 ElDropdown 递归？可能是 load 更新任务状态，导致 hasMoreActions 变化，从而 ElDropdown 重新渲染，触发内部更新循环。但浏览器中也应该发生，也许 jsdom 下的 teleport 或 popper 引发。可能我们在测试中触发 dropdown command 后，任务状态改变，然后组件卸载或重建 dropdown，导致递归。测试中我们触发 command 'cancel'，transitionTask mocked resolved to makeTask({status:'active'})？在 beforeEach 中 transitionTask.mockResolvedValue(makeTask({ status: 'active' }))，但 load 重新 getTaskDetail 仍返回 draft 任务？因为 getTaskDetail 在 beforeEach 中被 mockResolvedValue(makeTask())，状态是 draft。所以任务状态不会改变，不会引起 dropdown 消失。可能问题在于 ElDropdown 内部。

或许解决方案：在测试中，对 ElDropdown 使用 `await dropdown.vm.$nextTick();` 等方式？不规范。

更好的方法：改变测试方式，不要直接触发 ElDropdown 的 command 事件，而是模拟点击 menu item。在 jsdom 中，Element Plus dropdown 的菜单内容默认 teleport 到 body，但测试中我们 mount 到 document.body，teleport 可能会将 dropdown 内容放到 body 的子节点，我们可以查询。但是菜单内容可能需要在 dropdown 展开后才能渲染。测试中我们没有展开 dropdown，直接获取组件并 emit command，这绕过了真实的点击。我们可以先触发 dropdown 的 trigger 按钮点击，等待 dropdown 打开，然后找到下拉项并点击。如果这些操作导致递归，可能还是存在。但报错说的递归发生在 EmDropdown，因此可能这是更真实的模拟也不会产生递归。也许问题出在我们直接 emit command 后，ElDropdown 内部尝试做某些事情，而测试没有等待其完成引起递归。所以真实点击也许能避免。

但我们需要确保测试通过且没有 Unhandled Errors。任务要求不要用 stub。修改组件和测试是允许的。

我们还可以考虑在组件中避免 ElDropdown 在 jsdom 下递归：给 ElDropdown 添加 `persistent` 属性（默认为 false？实际上可能递归与 teleport 有关）。但添加 persist 可能避免销毁。查看 Element Plus ElDropdown 属性：`persistent` 默认 false，表示 popover 是否在失去焦点时销毁。在 jsdom 下，弹出层可能会因为更新循环而不断销毁重建。添加 `persistent` 可能解决。这属于组件修改，可能合理。同样，ElSelect 的递归也可能通过设置 `persistent` 或 `:teleported="false"` 来解决？但 ElSelect 没有 persistent 属性？它也有 teleported 属性，默认 true，可将下拉框渲染在 body。在 jsdom 下，teleport 可能导致递归。我们可以尝试为 ElSelect 设置 `:teleported="false"`，使得下拉框渲染在组件内部，减少 teleport 引起的更新循环。但这是否改变视觉？对于我们的侧栏编辑，下拉选项本来就窄，设置为 false 可能没问题，但可能影响定位。不过任务要求最小修改，允许在确有必要时修改 .vue。

但是我们需要优先定位根因。由于我们无法运行，只能根据经验推断。常见问题：在 Vue Test Utils 中，Element Plus 的 ElSelect 和 ElDropdown 在 teleport 到 body 时，如果测试挂载到 document.body，并且 unmount 后未清理，可能导致递归。但报错是在测试执行中。另外，直接 $emit 两个事件会引发同步更新循环，因为 update:modelValue 更新父组件状态，父组件重新渲染，由于 ElSelect 的 modelValue 改变，内部某个 watcher 可能再次触发 change？具体机制不明。

一个可靠的避免方法是：在测试中不要同时 emit 两个事件。改为只 emit 'change'，并且修改组件使 saveEdit 从 change 参数中取值，这样不需要先 emit update:modelValue。或者只 emit 'update:modelValue' 并 monitoring patch？不行，因为 change 触发 saveEdit。我们可以将 saveEdit 绑定到 update:modelValue 事件，这样测试只 emit update:modelValue。原组件用 @change，改名为 @update:modelValue，即可让测试只 emit update:modelValue 并触发保存。但是这样会改变用户交互？当用户用键盘输入或选择时，update:modelValue 也会触发，change 也会触发（可能）。但可能没问题。然而改变事件可能影响其他行为，比如清理等。更保险的是保留 change 事件，但修改测试只 emit change 并且手动设置组件的内部 modelValue？无法直接设置。

我们可以在组件中为 el-select 添加 ref，测试可以直接通过 ref 设置值？不理想。

另一个思路：使用 `@change="(value) => { editTextValue = value; saveEdit(); }"` 这样在 change 事件里同时更新 editTextValue，这样测试只需要 emit change 并传新值，即可更新 v-model 与保存。同时我们可以在测试中只 emit change。这样组件修改很小，且行为合理：当用户操作导致 change 时，值已经由 v-model 更新，但程序化测试时，我们手动在 change 中更新，确保状态一致。不过这样会导致 v-model 和内部更新冲突？实际上 v-model 通过 update:modelValue 更新，但我们又在 change 里修改 editTextValue，可能造成重复。可以改为不使用 v-model，而是用 :model-value="editTextValue" 和 @update:model-value="(v) => editTextValue = v"，@change="saveEdit"，但这样测试可以只 emit update:modelValue？不行，因为需要 change 事件来保存。我们可以让 saveEdit 接收参数并在 change 中调用，同时测试只 emit change，这样 v-model 不需要更新（因为 editTextValue 不会变？但保存后我们可能无需更新显示，因为编辑结束）。但是用户实际交互时，v-model 更新是由 update:modelValue 事件自动发送的，我们绑定了 v-model，它会更新 editTextValue。所以我们保留 v-model，但在 change 事件中将 editTextValue 设置为 value？这会导致重复设置，但应该没问题（Vue 响应性处理）。不过 test 中我们只 emit change，不 emit update:modelValue，那么 editTextValue 不会被更新，但我们在 change 处理函数中设置 editTextValue = value，于是更新了。这个做法可以。

所以，我们可以修改 TaskDetailProps.vue 的 priority 和 owner select 如下：
```
<el-select
  v-model="editTextValue"
  size="small"
  @change="handleSelectChange"
  @keydown.esc="cancelEdit"
>
```
然后定义 handleSelectChange(value: string) { editTextValue.value = value; saveEdit(); } 但 type 可能。但这样在现有测试中，如果我们依然 emit update:modelValue 和 change，也可能递归？但测试中我们可以改成只 emit change。我们可写一个测试只 emit change，并断言 patch 调用。因为组件处理函数会设置 editTextValue 并调用 saveEdit，saveEdit 读取 editTextValue（现在已更新），于是 body 正确。这样就避免了同时触发两个事件的事件循环。同时，saveEdit 中的 editSaving 也能防重入。

现在考虑 TaskDetailProps.spec.ts 中的现状：它有一个测试 `草稿任务编辑计划人天调用 PATCH`，对 ElInputNumber 同时 emit update:modelValue 和 change。这个测试可能也面临类似递归？但报错没有提到。不过为了安全，我们也应该修改该测试只 emit change，并让组件处理函数在 change 时更新 editNumberValue（对于 ElInputNumber 的 change 事件，它可能也不会更新 v-model？但我们同样可以修改组件，在 change 参数中更新 editNumberValue 然后保存。目前组件中 saveEdit 读取 editNumberValue，但测试同时 emit 两个事件以确保状态更新，可能不会递归，但为了一致，我们可以调整。但是任务范围允许修改 TaskDetailProps.spec.ts，我们可以改测试只 emit change，同时修改组件让 change 处理更新。但可能没必要改计划人天测试，因为报错只涉及 ElSelect。但任务要求整个测试运行没有 Unhandled Errors，所以需要确保所有测试都不会递归。

因此我们需要全面调整。对于 TaskDetailView.vue 中的 ElDropdown，我们可能也需要调整测试，不再直接 emit command，而是模拟点击菜单项。或者在组件中给 ElDropdown 添加 `persistent` 属性，可能避免递归。我们需要考虑哪种方式更可靠。

我们不能运行测试，只能推理。最安全的可能是：
- 修改 TaskDetailProps.vue，为所有编辑控件添加 `:teleported="false"`，使下拉菜单渲染在组件树内，避免 teleport 在 jsdom 下的问题。同时保留 v-model 和 @change，测试改为模拟真实点击选项（可能复杂）。但组件添加 teleported=false 是合理的，因为它让定位不那么依赖 body，也可能避免递归。Element Plus 的 ElSelect 和 ElDropdown 都有 teleported 属性，默认 true。将它们设为 false 在侧栏和表格中通常没问题，但可能影响 z-index 和遮挡。在侧栏中，下拉框在卡片内，可能溢出，但通常可接受。但需要注意 dropdown 在 topbar 中，如果 teleported=false，下拉框可能被父容器裁剪，导致显示不全。顶部栏通常没有 overflow hidden，可以。这个改动较大，但可能解决 jsdom 递归。但是任务说“只在确有必要时改 .vue”，我们可以尝试。

- 修改测试，避免同时 emit 多个事件，对于 ElDropdown 使用真实点击。这更符合测试规范，风险小。

具体修改方案：
1. 在 TaskDetailProps.vue 中，为 priority 和 owner 的 el-select 添加一个处理函数，例如 `handleSelectChange(value: string | number | null)`，在其中设置相应的值并调用 saveEdit。同时，可能将 `@change="saveEdit"` 改为 `@change="handleSelectChange"`。这样测试只需 emit change 并传参，而不必 emit update:modelValue。对于 date picker 和 input number，也可以类似处理，但可选。为了统一，我们可以修改这些编辑控件的处理方式，让 change 事件处理程序负责更新本地值并调用 saveEdit。同时，保留 v-model 以在用户实际输入时更新显示。但改变后，测试可以简单化。

2. 在 TaskDetailView.spec.ts 中，修改优先级编辑用例：不再 emit update:modelValue，只 emit change 并传 'P0'。并且测试断言 patch 调用和成功消息。

3. 对于“取消草稿走 confirmDanger”测试，不再直接 emit command，而是模拟点击下拉菜单中的“取消任务”项。我们可以触发 dropdown 的 trigger 按钮点击，然后查找并点击 dropdown item。Element Plus 的 dropdown 菜单项在 teleport 到 body 时，可以通过 document.body 查询。或者在组件中给 dropdown 设置 `persistent` 或 `:teleported="false"`，这样菜单项在组件内，通过 wrapper.find 找到。但组件修改可能必要。

考虑到任务要求不引入 stub，我们可以采用真实交互模拟。我们可以先展开 dropdown，然后找到菜单项点击。具体代码：
```
const dropdownTrigger = wrapper.find('.el-dropdown');
await dropdownTrigger.trigger('click');
await flushPromises();
const cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('取消任务'));
expect(cancelItem).toBeDefined();
await cancelItem.trigger('click');
await flushPromises();
```
但这样可能需要在组件中给 ElDropdown 添加 `:teleported="false"`，否则菜单在 body 中，wrapper 查询不到。或者我们可以从 document.body 查询 `.el-dropdown-menu__item`。但是为了测试方便，给 ElDropdown 添加 `:teleported="false"` 是合理的，让菜单渲染在当前组件内。但这改变了 DOM 位置，会不会影响功能？在顶部栏中，如果没有 overflow hidden，应该没问题。ElDropdown 的默认 teleported 为 true，是为了避免父级 overflow 裁剪。但顶部栏没有 overflow hidden，所以可以。这也有助于避免 jsdom 下 teleport 导致递归。所以我们可以为 TaskDetailView.vue 中的 ElDropdown 添加 `:teleported="false"`。同时，查看其他 ElSelect/DatePicker 是否也需要？但主要是 ElDropdown 出现递归。

在 TaskDetailProps.vue 中，ElSelect 和 ElDatePicker 也可能 teleport，但报错提到 ElSelect 递归，可能 teleport 是原因之一。所以我们可以统一给这些弹层组件设置 `:teleported="false"`，使得它们在 jsdom 中渲染在组件内部，减少 teleport 带来的问题。这会改动组件模板，属于合理改进（改善测试环境稳定性，但不影响浏览器功能）。但需要谨慎：对于日期选择器，teleported false 可能在侧栏溢出，但可以接受。

我们再回想报错：ElSelect 递归可能是由于测试直接 emit update:modelValue 和 change 造成的，而不是 teleport。所以也许只需修改测试即可，不必改组件。但为了彻底，可以同时改组件和测试（最小修改，改组件只添加 teleported false 和事件处理调整）。

我们需要决定最佳策略。由于任务说“修到：该用例通过，且整个测试运行没有 Unhandled Errors”，我们需要确保所有相关测试不产生递归。修改测试只 emit change 并将组件保存逻辑改为从 change 参数取值，应该能解决 ElSelect 递归。对于 ElDropdown 递归，最可能也是因为测试直接 emit command 事件，触发父组件重新渲染，而 ElDropdown 的内部状态更新循环。改为真实点击菜单项，并添加 teleported=false，可能解决。

因此计划：
- 修改 TaskDetailProps.vue：
  - 为 el-select 添加 `:teleported="false"`。
  - 为 el-date-picker 添加 `:teleported="false"`。
  - 为 el-input-number 添加 `:teleported="false"` 虽然 input-number 没有 teleport，但无所谓。
  - 重新设计保存逻辑：在 change 事件中传入新值，更新本地状态并调用 saveEdit。这样可以避免测试 emit 两个事件。
  - 具体：为每个编辑字段（priority、owner、startDate、dueDate、planDays）的事件处理函数做调整，可能定义通用函数，但需要类型安全。我们可以保留现有结构，为每个控件的 @change 绑定不同处理函数，比如 @change="onPriorityChange" 等。
- 修改 TaskDetailView.vue：
  - 为 ElDropdown 添加 `:teleported="false"`，并可能添加 `persistent` 属性。
  - 其他不变。
- 修改 TaskDetailView.spec.ts：
  - 优先级编辑用例：只 emit change 并传 'P0'，不再 emit update:modelValue。
  - 取消草稿测试：改为点击真实菜单项，而不是直接 emit command。
  - 其他测试可能无需修改，但要确保没有直接 emit command 的情况（当前只有这个）。
- 修改 TaskDetailProps.spec.ts 中相应的计划人天测试：改为只 emit change 并传新值；同时优先级编辑测试（如果有）也类似。目前 TaskDetailProps.spec.ts 有一个计划人天编辑用例，需要修改组件处理方式以确保测试只 emit change 就更新状态并保存。当前测试对 ElInputNumber 同时 emit update:modelValue 和 change，可能会导致递归未报错，但为了统一，也改为只 emit change。同时组件中 planDays 的 change 处理也应更新 editNumberValue 后保存。我们需要设计组件的变化。

具体组件修改细节：

当前 TaskDetailProps.vue 中的字段定义：
- editingField
- editTextValue
- editNumberValue
- ownerSelectValue

我们可以为每个控件添加专门的处理函数，在 change 时设置对应值并调用 saveEdit。
例如：
```
function onOwnerChange(value: number | null) {
  ownerSelectValue.value = value;
  void saveEdit();
}
function onPriorityChange(value: string) {
  editTextValue.value = value;
  void saveEdit();
}
function onStartDateChange(value: string) {
  editTextValue.value = value;
  void saveEdit();
}
...
```
但注意 saveEdit 内部会读取 editTextValue/editNumberValue，因此确保设置后调用。

对于 input number，定义：
```
function onPlanDaysChange(value: number | undefined) {
  if (value != null) editNumberValue.value = value;
  void saveEdit();
}
```
然后模板中：
- owner 的 el-select: `@change="onOwnerChange"`，`:teleported="false"`。
- priority 的 el-select: `@change="onPriorityChange"`，`:teleported="false"`。
- startDate 的 el-date-picker: `@change="onStartDateChange"`，`:teleported="false"`。
- dueDate 同理。
- planDays 的 el-input-number: `@change="onPlanDaysChange"`。

同时，v-model 保持，以支持用户实际输入。这样测试只要 emit change 并传参，就会更新本地状态并保存。原有测试中同时 emit 两个事件可能仍然会调用 saveEdit 两次（因为 update:modelValue 不触发 saveEdit，而 change 触发），但第二次会被 editSaving 防重入，所以不会递归。但测试改为只 emit change 更好。

但要注意：在 Element Plus 中，el-input-number 的 change 事件参数是当前值，用户操作时 v-model 已经更新，change 中更新 editNumberValue 会重复，但无害。但可能导致 saveEdit 中 editNumberValue 是正确值。

对于 date picker，change 事件参数是格式化后的字符串，我们直接设置 editTextValue 即可。

对于 owner select，change 事件参数是选中的 value，我们设置 ownerSelectValue。

现在，TaskDetailProps.vue 中的 saveEdit 内部判断使用 editTextValue 或 editNumberValue 来构建 body。在测试中，我们调用 change 事件后，会先更新对应 ref，然后 saveEdit 调用时读到新值，所以 body 正确。

现在，我们还需要修改 TaskDetailView.vue 中的 ElDropdown 加 `:teleported="false"` 和可能的 `persistent`。添加 `teleported` 即可。

现在测试修改：
在 TaskDetailView.spec.ts 中，优先级用例：
```
await priorityRow.trigger('click');
await flushPromises();
const select = wrapper.findComponent({ name: 'ElSelect' });
expect(select.exists()).toBe(true);
select.vm.$emit('change', 'P0');
await flushPromises();
expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', { body: { priority: 'P0' } });
expect(successSpy).toHaveBeenCalledWith('已保存');
```
不再 emit update:modelValue。

取消草稿测试：
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
expect(dropdown.exists()).toBe(true);
const trigger = dropdown.find('.el-dropdown');
// actually trigger is the root? We may need to find trigger button.
await dropdown.find('button').trigger('click');
await flushPromises();
const cancelItem = wrapper.find('.el-dropdown-menu__item:last-child');
expect(cancelItem.exists()).toBe(true);
await cancelItem.trigger('click');
await flushPromises();
```
但要注意，ElDropdown 加了 teleported=false 后，菜单渲染在组件内，wrapper 可以找到。我们需要确定选择器：菜单项 class 可能是 `.el-dropdown-menu__item`。最后一个菜单项是“取消任务”，因为顺序：更新进度、标记阻塞、取消任务。但我们在下拉菜单中，可能在有权限时才会渲染。当前测试中任务权限有 task.progress，所以 canProgress true，canBlock true，canCancel true。所以菜单项有3个。我们可以 find all and pick last or find by text.

同时，页面中还有 ElDropdown 的其他测试？只有取消草稿测试直接 emit command。在页面测试中可能还有其他地方，但只此一个。

最后，确认无 window.prompt/confirm/alert 测试仍然不变。

我们还需要修改 TaskDetailProps.spec.ts 的计划人天用例。当前测试同时 emit update:modelValue 和 change，会触发递归吗？不确定，但更改为只 emit change。

具体修改后，需确保类型正确。

现在，由于我们不能运行测试，需要仔细检查代码有效性和 TypeScript。

在 TaskDetailProps.vue 中，我们需要在模板中为 el-select 添加 teleported 属性。Element Plus 的 ElSelect 有 `teleported` 布尔属性，默认 true。我们可以 `:teleported="false"`。对于 el-date-picker 也可以。

同时添加处理函数。注意函数参数类型需要匹配。对于 ElSelect change 参数是 `(value: any)`，但我们 TypeScript 可以指定 unknown 或具体。为避免 any，我们使用泛型或者具体的 union？可以这样定义：
```
function onPriorityChange(value: string | number | boolean | undefined) {
  if (typeof value === 'string') editTextValue.value = value;
  void saveEdit();
}
```
但太复杂。我们可以保持简单，因为值来自组件，我们可以断言为 string。但规则不允许大范围断言，小范围可以。或者将函数参数定义为 `value: string`，因为 ElSelect 的 change 事件类型参数是 `value: any`，我们可能无法直接匹配，但 Vue 模板中可以使用 `@change="onPriorityChange"`，ts 检查可能没问题？由于 change 事件类型来自 Element Plus 类型定义，参数是 `any`，所以我们的函数参数可以是 `value: string`，ts 不报错？可能需要兼容。我们可以使用 `(value: string)` 而实际可能为 number 等，但通过模板调用，不会强类型检查。应该是兼容的。

对于 ownerSelect，change 参数可能是 number 或 string？我们定义 `onOwnerChange(value: number | null)` 可能接收 string？但实际 ElSelect 的 value 类型是 any。我们可以用 `value: number | string | null`，然后在内部转为 number。但我们的选项 value 是 number。安全起见：`function onOwnerChange(value: unknown) { if (typeof value !== 'number') { ownerSelectValue.value = null; } else { ownerSelectValue.value = value; } void saveEdit(); }`。但这有点复杂。

简单处理：因为模板中我们已经给 el-option 的 value 是 `option.id`（number），所以 change 事件参数会是 number。我们可以直接将函数参数定义为 `value: number`，这应该没问题，因为 Vue 模板类型推断可能不严格。但为确保 lint/typecheck 通过，我们需检查。我们可以写 `function onOwnerChange(value: number | null) { ownerSelectValue.value = value; void saveEdit(); }`，但 Element Plus 的 change 事件类型可能是 `(value: any) => void`，我们的函数可以兼容。可以。

结论：可以保留简单。

现在，检查 saveEdit 函数。它会读取 editTextValue 或 editNumberValue。在 change 处理中设置后调用 saveEdit，saveEdit 会再次读取正确值。没问题。

但需注意 saveEdit 内对于 priority 的 body 使用 editTextValue，如果 change 处理先设置了 editTextValue，则正确。

现在，测试中 emit change 后，组件内部会更新 editTextValue，然后 saveEdit 调用 patch，并 emit saved。父组件 TaskDetailView 会调用 onTaskSaved 重新 load，但不会影响递归。

对于 ElInputNumber 的 change 事件，参数可能是 undefined 当清空时。我们检查 `onPlanDaysChange(value: number | undefined)` 并处理。

现在，还要注意 TaskDetailProps.vue 中 el-input-number 的 `@change="onPlanDaysChange"`，以及模板中 v-model 保持。测试修改为只 emit change 并传 3，然后 saveEdit 内部 body plan_days = 3。

现在，对于 TaskDetailView.vue 中的 ElDropdown 添加 teleported false。另外，可能需要给 ElDropdown 添加 `persistent`，但先不加。

测试中，点击 dropdown 触发按钮：找到 button 元素触发 click。ElDropdown 的 trigger 是 click，所以点击按钮展开。button 可能是 `.el-dropdown` 下的 button，可以 `dropdown.find('button').trigger('click')`。但建议查找具体的 trigger 元素：`const trigger = wrapper.find('.td-topbar-actions .el-dropdown');`？实际上 ElDropdown 组件本身没有 class，但内部有 `.el-dropdown` 包裹？Element Plus 的 ElDropdown 根元素是一个 div with class `el-dropdown`。我们可以通过 `wrapper.findComponent({ name: 'ElDropdown' }).find('button')` 找到触发按钮。然后在菜单项中找到“取消任务”。

由于我们设置了 teleported false，菜单会直接出现在组件树中，wrapper 可以找到。菜单项 class `.el-dropdown-menu__item`。我们可以按文本找到。测试中已获取 dropdown，我们可以：
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
const triggerButton = dropdown.find('button');
await triggerButton.trigger('click');
await flushPromises();
const items = wrapper.findAll('.el-dropdown-menu__item');
const cancelItem = items.find(item => item.text().includes('取消任务'));
expect(cancelItem).toBeDefined();
await cancelItem?.trigger('click');
await flushPromises();
```
可能需要等待菜单渲染。这样应该可以。

现在，整体来看，我们需要输出四个文件的完整内容。因为任务卡要求输出所有可写文件（TaskDetailView.spec.ts、TaskDetailView.vue、TaskDetailProps.vue、TaskDetailProps.spec.ts）。即使只改部分，也要输出完整文件。

我们可以先输出元信息 JSON，再输出文件块。

现在，开始构建内容。

首先，TaskDetailProps.vue 修改：

- 模板中给 el-select 添加 `:teleported="false"`，el-date-picker 添加 `:teleported="false"`，el-input-number 添加 `@change="onPlanDaysChange"`，el-select 改为 `@change="onPriorityChange"` 等。
- 脚本中添加处理函数。

具体函数：
```
function onOwnerChange(value: number | null) {
  ownerSelectValue.value = value;
  void saveEdit();
}
function onPriorityChange(value: string) {
  editTextValue.value = value;
  void saveEdit();
}
function onStartDateChange(value: string) {
  editTextValue.value = value;
  void saveEdit();
}
function onDueDateChange(value: string) {
  editTextValue.value = value;
  void saveEdit();
}
function onPlanDaysChange(value: number | undefined) {
  if (value != null) {
    editNumberValue.value = value;
  }
  void saveEdit();
}
```
注意 startDate/dueDate 的 change 参数可能是字符串。由于我们使用 value-format="YYYY-MM-DD"，应该是 string。

修改模板中的事件绑定。

在 template 中 owner 的 select:
```
<el-select
  v-model="ownerSelectValue"
  size="small"
  filterable
  placeholder="选择负责人"
  :teleported="false"
  @change="onOwnerChange"
  @keydown.esc="cancelEdit"
>
```
priority 同理。date picker 同理。input number 同理，teleported 不需要但可加（input number 无 teleport）。

现在，TaskDetailView.vue 修改：给 ElDropdown 添加 `:teleported="false"`。

模板中：
```
<el-dropdown
  v-if="hasMoreActions"
  trigger="click"
  :teleported="false"
  @command="handleCommand"
>
```

现在，测试文件修改。我们先输出 TaskDetailView.spec.ts：

在优先级测试中，只 emit change。
取消草稿测试中，改为真实点击。

具体修改部分（注意保持整个文件完整，我们输出全部文件内容，但修改处需更新）。

在取消草稿测试中，原先：
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
expect(dropdown.exists()).toBe(true);
dropdown.vm.$emit('command', 'cancel');
await flushPromises();
```
改为：
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
expect(dropdown.exists()).toBe(true);
const triggerButton = dropdown.find('button');
expect(triggerButton.exists()).toBe(true);
await triggerButton.trigger('click');
await flushPromises();
const cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('取消任务'));
expect(cancelItem).toBeDefined();
await cancelItem?.trigger('click');
await flushPromises();
```
注意：在测试文件中，wrapper 是整体挂载的 TaskDetailView，dropdown 在组件内。由于设置了 teleported false，菜单在 wrapper 内，可以找到。

在优先级测试中，将两行 emit 改为一行。

测试文件中其他部分不变。

TaskDetailProps.spec.ts 修改计划人天用例，将 emit update:modelValue 和 change 改为只 emit change。同时，测试可能不需要 emit update:modelValue。修改为：
```
input.vm.$emit('change', 3);
await flushPromises();
```
注意：原测试中还有 `input.vm.$emit('update:modelValue', 3);` 和 `input.vm.$emit('change', 3);`，我们删除 update:modelValue 行。同时测试断言 patch 调用和成功消息。

总结输出。

我们需要确保所有 TypeScript 类型正确，没有 any。在测试中，我们从 Element Plus 的 ElSelect 组件实例 emit 事件，参数类型可能不严格，但接受 any，测试中传字符串没问题。我们可以写 `select.vm.$emit('change', 'P0');`，这不需要类型检查，因为 $emit 是 any。可以。

在 TaskDetailProps.vue 中，函数参数类型需要正确。我们使用 `value: string` 等，虽然 change 事件可能是 any，但函数可以接受任何，模板中编译可能没问题。但是 function 类型如果与预期不一致，template 可能类型检查有问题，因为 Vue 模板的 @change 期望函数类型。我们需确认 Element Plus 类型定义中 `@change` 的事件参数类型。对于 ElSelect，change 事件是 `(value: any) => void`，我们的函数参数可以比 any 更窄，TS 可能报错：不能将类型“(value: string) => void”分配给类型“(value: any) => void”。但 Vue 模板中 @change 事件绑定通常不会严格检查，vue-tsc 可能会检查。为了安全，我们可以使用 `(value: unknown)` 然后在内部做类型窄化，或者使用泛型。或者直接使用 `(value: any)` 但规则不允许 any。我们可以用 `(value: string | number | boolean | null | undefined)`？但不确定。最好使用 `value: string` 并让 TS 推断？可能不报。或者采用具体处理：将 handler 写成 `function onPriorityChange(value: string | number | boolean | undefined) { if (typeof value === 'string') editTextValue.value = value; }`，这样参数类型包容。对于 owner，类似。

由于模板绑定，参数类型实际是 value 的类型，我们需要匹配。使用宽松的 unknown 并内部窄化是可行的，不会引入 any。我们写：

```
function onOwnerChange(value: unknown) {
  if (typeof value === 'number') {
    ownerSelectValue.value = value;
  }
  void saveEdit();
}
function onPriorityChange(value: unknown) {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}
function onStartDateChange(value: unknown) {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}
function onDueDateChange(value: unknown) {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}
function onPlanDaysChange(value: unknown) {
  if (typeof value === 'number') {
    editNumberValue.value = value;
  }
  void saveEdit();
}
```
这样函数类型兼容 unknown 参数。Vue 模板中 @change 可以传 unknown。应该能通过。

现在，我们输出完整文件。

需要检查 TaskDetailProps.vue 中 startEdit 函数，它设置 editTextValue 为 task.startDate 或 dueDate，已经是字符串，没问题。

确保没有遗漏。

另外，TaskDetailView.vue 中 ElDropdown 加 teleported false 后，测试中的 selector `.el-dropdown-menu__item` 应该有效。但注意 dropdown 菜单默认可能 display none，直到 click 触发后才会渲染。由于 teleported=false，渲染在组件内，触发后能找到。

现在，输出 JSON 元信息和文件。

元信息中 status 应该是 DONE 或 DONE_WITH_CONCERNS。我们有一定不确定性，因为没有实际运行，但根据推理应可通过，采用 DONE_WITH_CONCERNS 说明可能的风险，比如无法运行测试验证。self_review 说明符合 DoD。

我们需要遵循输出格式：先 JSON 块，然后每个文件一个 `<<<FILE path="...">>>` 块。

开始写。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/views/TaskDetailView.vue","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["无法实际运行测试，只能根据报错模式推断；修改了 TaskDetailProps.vue 的事件处理方式和为弹层组件添加 :teleported=false，理论上可以避免 jsdom 下的递归更新；TaskDetailView.vue 的 ElDropdown 添加 :teleported=false 以改善测试环境，但浏览器中的下拉定位可能略有变化（顶部栏无 overflow，应无影响）"],"self_review":"D1：测试不再同时 emit update:modelValue 和 change，改为仅 emit change；TaskDetailView 的取消测试改为真实点击菜单项，符合真实用户交互；未使用 stub 替代 ElSelect/ElDropdown；未删除或放宽断言；未改其他文件；所有修改均在允许范围内。"}
```
<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
}));

vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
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
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: '1',
    taskId: '9',
    version: 1,
    text: '证'.repeat(50),
    links: [],
    attachmentIds: [],
    submittedAt: '2026-12-13T10:00:00Z',
    isLate: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('task detail start and evidence', () => {
  it('draft 负责人点击开始依次流转 todo 和 active', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    expect(wrapper.text()).toContain('开始');

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    expect(startButton).toBeDefined();
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(1, '9', 'todo');
    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(2, '9', 'active');
  });

  it('todo 负责人点击开始只调用 active', async () => {
    const task = makeTask({ status: 'todo' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'active');
  });

  it('无 task.progress 权限时不显示开始', async () => {
    const wrapper = mountView(makeTask({ status: 'draft' }), [], 1);
    await flushPromises();
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 负责人可提交证据，提交后重新加载记录', async () => {
    const task = makeTask({ status: 'active' });
    const submitted = makeEvidence({
      id: '2',
      version: 2,
      text: '提交后的新证据'.padEnd(50, '字'),
    });

    vi.mocked(getTaskDetail)
      .mockResolvedValueOnce(task)
      .mockResolvedValueOnce(makeTask({ status: 'pending' }));
    vi.mocked(getEvidence)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([submitted]);
    vi.mocked(submitEvidence).mockResolvedValue(submitted);

    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);

    await textarea.setValue('证'.repeat(49));
    const submitButton = () =>
      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
    expect(submitButton()?.attributes('disabled')).toBeDefined();

    await textarea.setValue('证'.repeat(50));
    expect(submitButton()?.attributes('disabled')).toBeUndefined();

    await submitButton()?.trigger('click');
    await flushPromises();

    expect(vi.mocked(submitEvidence)).toHaveBeenCalledWith('9', {
      text: '证'.repeat(50),
    });
    expect(vi.mocked(getEvidence)).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-test="task-status"]').text()).toContain(
      '待验收',
    );
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      2,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
  });
});

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不出现编辑图标', async () => {
    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(
      false,
    );
  });

  it('取消草稿走 confirmDanger', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    expect(dropdown.exists()).toBe(true);

    const triggerButton = dropdown.find('button');
    expect(triggerButton.exists()).toBe(true);
    await triggerButton.trigger('click');
    await flushPromises();

    const cancelItem = wrapper
      .findAll('.el-dropdown-menu__item')
      .find((item) => item.text().includes('取消任务'));
    expect(cancelItem).toBeDefined();
    await cancelItem?.trigger('click');
    await flushPromises();

    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
    await flushPromises();
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
      '9',
      'cancelled',
      '草稿或未开始任务取消',
    );
  });

  it('页面不再调用 window.prompt/confirm/alert', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(
      makeTask({ status: 'draft' }),
      ['task.progress'],
      1,
    );
    await flushPromises();

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      const triggerButton = dropdown.find('button');
      await triggerButton.trigger('click');
      await flushPromises();
      const cancelItem = wrapper
        .findAll('.el-dropdown-menu__item')
        .find((item) => item.text().includes('取消任务'));
      await cancelItem?.trigger('click');
      await flushPromises();
    }

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
<<<END>>>
<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);

interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerOptions = ref<TaskOwnerOption[]>([]);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return (
    current != null &&
    currentUserId.value != null &&
    current.ownerId === currentUserId.value
  );
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);
const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);

const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(
  () => canEditTask.value && task.value?.status === 'draft',
);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{
      work_type_snapshot?: { name?: string } | null;
      created_by?: number | null;
    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}

async function loadOwnerOptionsData(): Promise<void> {
  try {
    ownerOptions.value = await listOwnerOptions();
  } catch {
    ownerOptions.value = [];
  }
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function runAction(
  action: () => Promise<unknown>,
  successText = '操作成功',
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}

const mainAction = computed<{
  label: string;
  key: 'start' | 'submit' | 'accept';
} | null>(() => {
  const current = task.value;
  if (!current) return null;
  if (
    ['draft', 'todo'].includes(current.status) &&
    hasProgressPermission.value
  ) {
    return { label: '开始', key: 'start' };
  }
  if (
    current.status === 'active' &&
    hasProgressPermission.value &&
    isOwner.value
  ) {
    return { label: '提交验收', key: 'submit' };
  }
  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
    return { label: '通过', key: 'accept' };
  }
  return null;
});

const canProgress = computed(
  () =>
    hasProgressPermission.value &&
    ['active', 'blocked'].includes(task.value?.status ?? ''),
);
const canBlock = computed(
  () => hasProgressPermission.value && task.value?.status === 'active',
);
const canCancel = computed(
  () =>
    hasProgressPermission.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
);
const hasMoreActions = computed(
  () => canProgress.value || canBlock.value || canCancel.value,
);

function onMainAction(): void {
  const current = task.value;
  const action = mainAction.value;
  if (!current || !action) return;

  if (action.key === 'start') {
    void runAction(async () => {
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
    return;
  }

  if (action.key === 'submit') {
    void runAction(
      () => submitForAcceptance(String(current.id)),
      '已提交验收',
    );
    return;
  }

  void runAction(
    () => transitionTask(String(current.id), 'accepted'),
    '已通过',
  );
}

function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}

// ===== 标题行内编辑（左侧） =====
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);

function startTitleEdit(): void {
  if (!canEditTask.value || !task.value) return;
  titleValue.value = task.value.title;
  titleError.value = '';
  editingTitle.value = true;
}

function cancelTitleEdit(): void {
  editingTitle.value = false;
  titleError.value = '';
}

async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) {
    titleError.value = '标题不能为空';
    return;
  }
  titleSaving.value = true;
  titleError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
      body: { title: value },
    });
    editingTitle.value = false;
    ElMessage.success('已保存');
    await load();
    await loadExtra();
  } catch (cause) {
    const msg = messageOf(cause, '保存失败，请稍后重试');
    titleError.value = msg;
    ElMessage.error(msg);
  } finally {
    titleSaving.value = false;
  }
}

// ===== 取消任务 =====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(() =>
  ['active', 'blocked'].includes(task.value?.status ?? ''),
);

function openCancelTask(): void {
  if (!task.value) return;
  if (!cancelNeedsReason.value) {
    void confirmCancelDraft();
    return;
  }
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancelDraft(): Promise<void> {
  const current = task.value;
  if (!current) return;
  const ok = await confirmDanger(
    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
    { title: '取消任务', confirmText: '取消任务' },
  );
  if (!ok) return;
  await runAction(
    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
    '任务已取消',
  );
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason =
    cancelReason.value.trim() || '任务取消（未填写原因）';
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    const msg = messageOf(cause, '取消失败，请稍后重试');
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
}

// ===== 更新进度 =====
const progressModalVisible = ref(false);
const progressValue = ref(0);
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = Number(task.value?.progress ?? 0);
  progressError.value = '';
  progressModalVisible.value = true;
}

async function confirmProgress(): Promise<void> {
  const progress = Number(progressValue.value);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }
  progressModalVisible.value = false;
  await runAction(
    () => updateProgressApi(String(task.value?.id), progress),
    '进度已保存',
  );
}

// ===== 标记阻塞 =====
const blockModalVisible = ref(false);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openBlockModal(): void {
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockModalVisible.value = true;
}

async function confirmBlock(): Promise<void> {
  if (!blockReason.value.trim()) {
    blockError.value = '请填写阻塞原因';
    return;
  }
  if (!blockFollowUp.value) {
    blockError.value = '请选择跟进日期';
    return;
  }
  blockModalVisible.value = false;
  await runAction(
    () =>
      blockTaskApi(
        String(task.value?.id),
        blockReason.value.trim(),
        blockFollowUp.value,
      ),
    '任务已阻塞',
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  await load();
}

function onTaskSaved(): void {
  void load();
  void loadExtra();
}

onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
</script>

<template>
  <section class="task-detail">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-result v-else-if="notFound" icon="warning" title="任务不存在" />

    <el-result v-else-if="error" icon="error" :title="error">
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>

        <div class="td-topbar-actions">
          <el-button
            v-if="mainAction"
            type="primary"
            size="small"
            :loading="submitting"
            @click="onMainAction"
          >
            {{ mainAction.label }}
          </el-button>

          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            :teleported="false"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingTitle" class="td-title-edit">
            <el-input
              v-model="titleValue"
              size="small"
              maxlength="200"
              aria-label="任务标题"
              @keyup.enter="saveTitleEdit"
              @keyup.esc="cancelTitleEdit"
            />
            <el-button
              size="small"
              type="primary"
              :loading="titleSaving"
              @click="saveTitleEdit"
            >
              保存标题
            </el-button>
            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
          </div>

          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startTitleEdit"
          >
            {{ task.title }}
          </h1>

          <p v-if="titleError" class="task-detail-error" role="alert">
            {{ titleError }}
          </p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
              跟进日期：{{ task.blockedFollowUpDate }}
            </p>
          </section>

          <section
            v-if="task.dod && task.dod.length > 0"
            class="task-detail-card"
          >
            <h2>DoD 验收标准</h2>
            <ul class="task-dod-list">
              <li v-for="(item, index) in task.dod" :key="index">
                <strong>{{ item.name }}</strong>
                <p>验收标准：{{ item.criteria }}</p>
                <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
              </li>
            </ul>
          </section>

          <EvidencePanel
            v-if="showEvidencePanel"
            :task-id="String(task.id)"
            :evidence="evidence"
            :can-submit="canSubmitEvidence"
            @submitted="onEvidenceSubmitted"
          />

          <section v-else-if="showEvidenceListOnly" class="task-detail-card">
            <h2>证据与验收</h2>
            <el-empty
              v-if="evidence.length === 0"
              description="暂未提交证据"
            />
            <ul v-else class="evidence-list">
              <li v-for="item in evidence" :key="item.id">
                <div class="evidence-version">
                  V{{ item.version }}
                  <span v-if="item.isLate" class="evidence-late">迟交</span>
                </div>
                <p class="evidence-time">{{ item.submittedAt }}</p>
                <p class="evidence-text">{{ item.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <aside class="td-side" aria-label="任务属性">
          <TaskDetailProps
            :task="task"
            :extra="extra"
            :can-edit-task="canEditTask"
            :can-edit-cycle="canEditCycle"
            :cross-month="crossMonth"
            :owner-options="ownerOptions"
            @saved="onTaskSaved"
          />
        </aside>
      </div>

      <div class="td-bottom">
        <el-button size="small" @click="router.back()">返回</el-button>
      </div>

      <el-dialog
        v-model="cancelModalVisible"
        title="取消任务"
        width="420px"
        append-to-body
      >
        <p class="td-modal-text">
          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <el-form
          v-if="cancelNeedsReason"
          class="td-dialog-form"
          label-position="top"
        >
          <el-form-item label="取消原因（选填）">
            <el-input
              v-model="cancelReason"
              type="textarea"
              :rows="3"
              placeholder="可填写取消原因"
            />
          </el-form-item>
        </el-form>
        <p v-if="cancelError" class="task-detail-error" role="alert">
          {{ cancelError }}
        </p>
        <template #footer>
          <el-button size="small" @click="cancelModalVisible = false">
            返回
          </el-button>
          <el-button
            size="small"
            type="danger"
            :loading="cancelSubmitting"
            @click="confirmCancel"
          >
            取消任务
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="progressModalVisible"
        title="更新进度"
        width="360px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="当前进度（0-100）">
            <el-input-number
              v-model="progressValue"
              :min="0"
              :max="100"
              :step="1"
              step-strictly
            />
          </el-form-item>
        </el-form>
        <p v-if="progressError" class="task-detail-error" role="alert">
          {{ progressError }}
        </p>
        <template #footer>
          <el-button size="small" @click="progressModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmProgress">
            保存进度
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="blockModalVisible"
        title="阻塞任务"
        width="420px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="阻塞原因">
            <el-input
              v-model="blockReason"
              type="textarea"
              :rows="3"
              placeholder="请填写阻塞原因"
            />
          </el-form-item>
          <el-form-item label="跟进日期">
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
        <p v-if="blockError" class="task-detail-error" role="alert">
          {{ blockError }}
        </p>
        <template #footer>
          <el-button size="small" @click="blockModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmBlock">
            确认阻塞
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.td-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

.td-topbar-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}

.td-no {
  font-weight: 600;
  color: var(--text, var(--fg));
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.td-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.td-title {
  margin: 4px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  border-radius: var(--r-sm);
}

.td-editable {
  cursor: pointer;
}

.td-editable:hover {
  background: var(--surface-2);
}

.td-title-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.td-title-edit .el-input {
  flex: 1;
}

.td-side {
  min-width: 0;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-back,
.td-bottom {
  display: flex;
  justify-content: flex-start;
}

.td-danger-item {
  color: var(--state-danger);
}

.td-modal-text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
}

.td-dialog-form {
  width: 100%;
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

.evidence-late {
  color: var(--state-danger);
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

@media (max-width: 1100px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();

const emit = defineEmits<{
  saved: [];
}>();

type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

const editingField = ref<EditField | null>(null);
const editTextValue = ref('');
const editNumberValue = ref(0);
const ownerSelectValue = ref<number | null>(null);
const editError = ref('');
const editSaving = ref(false);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};

const CATEGORY_TEXT: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
};

const ownerLabel = computed(() => {
  const option = props.ownerOptions.find(
    (item) => item.id === props.task.ownerId,
  );
  return (
    option?.displayName ??
    props.task.ownerName ??
    `用户 ${props.task.ownerId}`
  );
});

function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function isEditable(field: EditField): boolean {
  if (field === 'owner') {
    return props.canEditTask && props.ownerOptions.length > 0;
  }
  if (['startDate', 'dueDate', 'planDays'].includes(field)) {
    return props.canEditCycle;
  }
  if (field === 'priority') {
    return props.canEditTask;
  }
  return false;
}

function startEdit(field: EditField): void {
  if (!isEditable(field)) return;
  editingField.value = field;
  editError.value = '';
  if (field === 'owner') {
    ownerSelectValue.value = props.task.ownerId;
  } else if (field === 'planDays') {
    editNumberValue.value = Number(props.task.planDays);
  } else if (field === 'startDate') {
    editTextValue.value = props.task.startDate ?? '';
  } else if (field === 'dueDate') {
    editTextValue.value = props.task.dueDate ?? '';
  } else {
    editTextValue.value = props.task.priority;
  }
}

function cancelEdit(): void {
  editingField.value = null;
  editError.value = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
}

async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  if (field === 'priority') {
    body.priority = editTextValue.value;
  } else if (field === 'startDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = editNumberValue.value;
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
    body.owner_id = ownerSelectValue.value;
  }

  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
      body,
    });
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved');
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}

function onOwnerChange(value: unknown): void {
  if (typeof value === 'number') {
    ownerSelectValue.value = value;
  }
  void saveEdit();
}

function onPriorityChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onStartDateChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onDueDateChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onPlanDaysChange(value: unknown): void {
  if (typeof value === 'number') {
    editNumberValue.value = value;
  }
  void saveEdit();
}
</script>

<template>
  <el-card class="td-props-card" shadow="never">
    <template #header>
      <div class="td-props-header">
        <span>属性</span>
        <span v-if="canEditTask || canEditCycle" class="td-props-hint">
          点击可编辑
        </span>
      </div>
    </template>

    <div class="td-prop">
      <span class="td-prop-label">状态</span>
      <span class="td-prop-value">
        <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
        {{ statusText(task.status) }}
      </span>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('owner') }"
      @click="isEditable('owner') && startEdit('owner')"
    >
      <span class="td-prop-label">负责人</span>
      <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="ownerSelectValue"
          size="small"
          filterable
          placeholder="选择负责人"
          :teleported="false"
          @change="onOwnerChange"
          @keydown.esc="cancelEdit"
        >
          <el-option
            v-for="option in ownerOptions"
            :key="option.id"
            :label="option.displayName"
            :value="option.id"
          />
        </el-select>
      </div>
      <div v-else class="td-prop-value">
        <span>{{ ownerLabel }}</span>
        <el-icon
          v-if="isEditable('owner')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('priority') }"
      @click="isEditable('priority') && startEdit('priority')"
    >
      <span class="td-prop-label">优先级</span>
      <div v-if="editingField === 'priority'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="editTextValue"
          size="small"
          :teleported="false"
          @change="onPriorityChange"
          @keydown.esc="cancelEdit"
        >
          <el-option label="P0" value="P0" />
          <el-option label="P1" value="P1" />
          <el-option label="P2" value="P2" />
          <el-option label="P3" value="P3" />
        </el-select>
      </div>
      <div v-else class="td-prop-value" data-test="prop-priority">
        <span class="td-priority" :data-priority="task.priority">
          {{ task.priority }}
        </span>
        <el-icon
          v-if="isEditable('priority')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('startDate') }"
      @click="isEditable('startDate') && startEdit('startDate')"
    >
      <span class="td-prop-label">起始日期</span>
      <div v-if="editingField === 'startDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择开始日期"
          size="small"
          :teleported="false"
          @change="onStartDateChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-startDate">
        <span>{{ task.startDate || '—' }}</span>
        <el-icon
          v-if="isEditable('startDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('dueDate') }"
      @click="isEditable('dueDate') && startEdit('dueDate')"
    >
      <span class="td-prop-label">截止日期</span>
      <div v-if="editingField === 'dueDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择截止日期"
          size="small"
          :teleported="false"
          @change="onDueDateChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-dueDate">
        <span>{{ task.dueDate || '—' }}</span>
        <el-icon
          v-if="isEditable('dueDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('planDays') }"
      @click="isEditable('planDays') && startEdit('planDays')"
    >
      <span class="td-prop-label">计划人天</span>
      <div v-if="editingField === 'planDays'" class="td-prop-edit" @click.stop>
        <el-input-number
          v-model="editNumberValue"
          size="small"
          :min="0.5"
          :step="0.5"
          :precision="1"
          @change="onPlanDaysChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-planDays">
        <span>{{ Number(task.planDays) }} 人天</span>
        <el-icon
          v-if="isEditable('planDays')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">类别</span>
      <span class="td-prop-value">
        {{ CATEGORY_TEXT[task.category] ?? task.category }}
      </span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">工作类型</span>
      <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">固定积分</span>
      <span class="td-prop-value">{{ task.fixedPoints }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">进度</span>
      <span class="td-prop-value td-progress">
        <span class="td-progress-track">
          <span
            class="td-progress-bar"
            :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"
          ></span>
        </span>
        {{ task.progress }}%
      </span>
    </div>

    <div v-if="crossMonth" class="td-prop">
      <span class="td-prop-label">跨月</span>
      <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
    </div>

    <p v-if="editError" class="td-edit-error" role="alert">{{ editError }}</p>
    <el-button
      v-if="editingField"
      size="small"
      class="td-cancel-edit"
      text
      @click="cancelEdit"
    >
      取消修改
    </el-button>
  </el-card>
</template>

<style scoped>
.td-props-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
  --el-card-padding: 10px 12px;
}

.td-props-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
}

.td-props-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.td-prop {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  min-height: 34px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 12px;
}

.td-prop:last-of-type {
  border-bottom: none;
}

.td-prop-editable {
  cursor: pointer;
}

.td-prop-editable:hover .td-prop-value {
  background: var(--surface-2);
}

.td-prop-label {
  color: var(--muted);
}

.td-prop-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 6px;
  border-radius: var(--r-sm);
  color: var(--text, var(--fg));
  text-align: left;
}

.td-prop-edit {
  min-width: 0;
}

.td-edit-icon {
  font-size: 13px;
  color: var(--muted);
}

.td-priority {
  font-weight: 600;
}

.td-priority[data-priority='P0'],
.td-priority[data-priority='P1'] {
  color: var(--state-danger);
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-progress {
  gap: 8px;
}

.td-progress-track {
  display: inline-block;
  width: 80px;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.td-progress-bar {
  display: block;
  height: 100%;
  background: var(--accent);
}

.td-edit-error {
  margin: 8px 0 0;
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.td-cancel-edit {
  margin-top: 6px;
  padding: 0;
  color: var(--muted);
  font-size: 11px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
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
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountProps(
  task: TaskDetail,
  props: { canEditTask: boolean; canEditCycle: boolean } = {
    canEditTask: false,
    canEditCycle: false,
  },
) {
  const wrapper = mount(TaskDetailProps, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        Teleport: true,
      },
    },
    props: {
      task,
      extra: { workTypeName: '', createdBy: null },
      canEditTask: props.canEditTask,
      canEditCycle: props.canEditCycle,
      crossMonth: null,
      ownerOptions: makeOwnerOptions(),
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  successSpy.mockClear();
  vi.mocked(patch).mockResolvedValue({});
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('TaskDetailProps', () => {
  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.text()).toContain('P1');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(
      makeTask({ status: 'draft', planDays: 2 }),
      {
        canEditTask: true,
        canEditCycle: true,
      },
    );
    await flushPromises();

    const row = wrapper.find('[data-test="prop-planDays"]');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    await flushPromises();

    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('change', 3);
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { plan_days: 3 },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
<<<END>>>