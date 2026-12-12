# TK-30c 诊断

- 规格有误：True
- 根因：实际被审核/测试的 HalfStepInput.vue 仍保留旧版提交绑定：模板 input 上同时存在 @change="commit" 与 @blur="commit"。合法输入 2.5 时，change 已 emit 一次，随后 blur 再次提交；由于测试 mount 没有父组件同步 modelValue，props.modelValue 仍为 2，第二次 commit 仍满足 value !== props.modelValue，再次 emit 2.5，得到 [[2.5],[2.5]]。非法输入 2.3 时，第一次 change 已回退 text/target 为 '2' 并设置 innerError；随后 blur 的第二次 commit 读到 raw='2'，判定为合法且等于当前 props.modelValue，清空 innerError，导致 .field-error 元素消失，测试在空 DOMWrapper 上调用 .text() 报错。该问题的规格源头是：原任务规格要求同时绑定 @change 和 @blur，与后续总管诊断要求“只绑定 @change”自相矛盾。

1. HalfStepInput.vue 模板 input 上只允许 :value="text"、@input="text = ($event.target as HTMLInputElement).value"、@change="commit" 三个绑定；物理删除 @blur="commit"、所有 @keyup/@keydown 提交逻辑。
2. commit(raw) 只能在 @change 中执行一次：trim 后空串视为非法；合法条件=Number.isFinite(value) && value>=props.min && value<=props.max && Number.isInteger(value*2)；合法且 value !== props.modelValue 才 emit('update:modelValue', value) 且只 emit 一次；合法但等于当前值不 emit。
3. 非法或空串分支必须同时同步本地状态与 DOM：text.value = String(props.modelValue)；const target = event.target as HTMLInputElement; target.value = String(props.modelValue)；设置 innerError 后绝不 emit。
4. 错误文案统一为：非数字/非 0.5 步进/空串 →「请输入 0.5 的整数倍」；越界 →「请输入 ${props.min} 到 ${props.max} 之间的值」。模板必须渲染 <p v-if="innerError || error" class="field-error" role="alert">{{ innerError || error }}</p>。
5. watch(() => props.modelValue) 只同步 text.value = String(value)；不要在 watch 中直接写 DOM inputRef.value。
6. 原规格中“绑定 @change 与 @blur 都 commit”的条款作废，改为：仅 @change 提交；测试中 change 后 trigger('blur') 应只是普通 blur 事件，不再触发提交，合法用例长度必须为 1。
7. 验收执行 pnpm --filter @rdw/web test -t "half step input"：合法输入 2.5 应 emitted 长度为 1 且值为 [2.5]；2.3/101/空串应零 emit、input.value 回到 '2'、.field-error 文本分别匹配错误文案；回车不产生额外 emit。
