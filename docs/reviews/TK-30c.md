# 审核报告 TK-30c 基础组件 B-3：0.5 步进数字输入

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：2（上限 3）　本任务费用（估算）：$0.0965
- 敏感类别：无

## 最后一轮审核员结论
- verdict：**needs_changes**　HalfStepInput.vue 模板仍同时绑定 @change 和 @blur 提交，导致合法输入 emit 两次、非法输入错误提示被第二次 commit 清空，6 个测试失败；需按最新诊断删除 @blur 提交。
### P0（1）
- `apps/web/src/components/form/HalfStepInput.vue` 模板 input 上同时存在 @change="commit" 与 @blur="commit"，违反最新诊断“只绑定 @change，物理删除 @blur 提交”。合法输入 2.5 时 change 已 emit 一次，blur 再次提交；由于测试 mount 未同步 props.modelValue，第二次 commit 仍满足 value !== props.modelValue，再次 emit 2.5，导致 emitted 长度为 2。非法输入 2.3 时 change 已回退并设置 innerError，blur 的第二次 commit 读到 '2' 判定合法且等于当前 modelValue，清空 innerError，导致 .field-error 消失，测试报错。 → 删除模板 input 上的 @blur="commit"，只保留 :value="text"、@input="text = ($event.target as HTMLInputElement).value"、@change="commit" 三个绑定。
### P1（1）
- `apps/web/src/components/form/HalfStepInput.vue` commit() 中合法分支无条件执行 target.value = String(value)，在合法且等于当前 modelValue 时也会直接写 DOM，虽然不 emit，但绕过了 :value="text" 的声明式驱动，且与“DOM 只由 :value 驱动”的约定不一致。 → 合法分支只更新 text.value = String(value) 并清空 innerError；不要直接写 target.value。若 value !== props.modelValue 才 emit。
### P2（1）
- `apps/web/src/components/form/HalfStepInput.vue` setInvalid 中同时写 text.value 和 target.value 属于冗余同步；在删除 @blur 后，仅 text.value 回退即可由 :value 驱动 DOM。 → setInvalid 只更新 text.value = String(props.modelValue) 和 innerError.value = message，删除 target.value 赋值。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过
- half step input：❌ 失败

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 41ms
apps/web test:  ❯ src/components/form/HalfStepInput.spec.ts (7 tests | 6 failed) 83ms
apps/web test:    × half step input > 合法输入 2.5：change 后仅 emit 一次，blur 不重复提交 45ms
apps/web test:      → expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
apps/web test:    × half step input > 非法输入 2.3：change 后回退且零 emit，错误提示可见 11ms
apps/web test:      → expected false to be true // Object.is equality
apps/web test:    × half step input > 越界输入 101：change 后回退且零 emit，范围错误提示可见 7ms
apps/web test:    × half step input > 空串输入：change 后回退且零 emit，错误提示为 0.5 倍数 6ms
apps/web test:    × half step input > 非数字输入 abc：change 后回退且零 emit，错误提示为 0.5 倍数 8ms
apps/web test:    × half step input > 回车 keyup 不触发提交 4ms
apps/web test:      → expected [ [ 2.5 ] ] to be undefined
apps/api test:  ❯ src/modules/rbac/scope.spec.ts (17 tests | 1 failed) 19ms
apps/api test:    × assertNotSelfReview > 自审且 BOSS 但未提供 audit 时不抛错 9ms
apps/api test:      → expected [Function] to not throw an error but 'AppError: 不能审核自己的任务' was thrown
apps/web test: ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 6 ⎯⎯⎯⎯⎯⎯⎯
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 合法输入 2.5：change 后仅 emit 一次，blur 不重复提交
apps/web test: AssertionError: expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
apps/web test: - Expected
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非法输入 2.3：change 后回退且零 emit，错误提示可见
apps/web test: AssertionError: expected false to be true // Object.is equality
apps/web test:      36|     const error = wrapper.find('.field-error');
apps/web test:      37|     expect(error.exists()).toBe(true);
apps/web test:      38|     expect(error.text()).toContain('请输入 0.5 的整数倍');
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 越界输入 101：change 后回退且零 emit，范围错误提示可见
apps/web test:      53|     const error = wrapper.find('.field-error');
apps/web test:      54|     expect(error.exists()).toBe(true);
apps/web test:      55|     expect(error.text()).toContain('请输入 0 到 100 之间的值');
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 空串输入：change 后回退且零 emit，错误提示为 0.5 倍数
apps/web test:      70|     const error = wrapper.find('.field-error');
apps/web test:      71|     expect(error.exists()).toBe(true);
apps/web test:      72|     expect(error.text()).toContain('请输入 0.5 的整数倍');
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非数字输入 abc：change 后回退且零 emit，错误提示为 0.5 倍数
apps/web test:      87|     const error = wrapper.find('.field-error');
apps/web test:      88|     expect(error.exists()).toBe(true);
apps/web test:      89|     expect(error.text()).toContain('请输入 0.5 的整数倍');
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 回车 keyup 不触发提交
apps/web test: AssertionError: expected [ [ 2.5 ] ] to be undefined
apps/web test: - Expected:
apps/web test:  Test Files  1 failed | 5 
```
### half step input
```
【关键报错行】
 ❯ src/components/form/HalfStepInput.spec.ts (7 tests | 6 failed) 55ms
   × half step input > 合法输入 2.5：change 后仅 emit 一次，blur 不重复提交 29ms
     → expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
   × half step input > 非法输入 2.3：change 后回退且零 emit，错误提示可见 9ms
     → expected false to be true // Object.is equality
   × half step input > 越界输入 101：change 后回退且零 emit，范围错误提示可见 4ms
   × half step input > 空串输入：change 后回退且零 emit，错误提示为 0.5 倍数 3ms
   × half step input > 非数字输入 abc：change 后回退且零 emit，错误提示为 0.5 倍数 4ms
   × half step input > 回车 keyup 不触发提交 3ms
     → expected [ [ 2.5 ] ] to be undefined
 Test Files  1 failed | 5 skipped (6)
      Tests  6 failed | 1 passed | 73 skipped (80)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests -t 'half step input'`
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 6 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 合法输入 2.5：change 后仅 emit 一次，blur 不重复提交
AssertionError: expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
- Expected
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非法输入 2.3：change 后回退且零 emit，错误提示可见
AssertionError: expected false to be true // Object.is equality
     36|     const error = wrapper.find('.field-error');
     37|     expect(error.exists()).toBe(true);
     38|     expect(error.text()).toContain('请输入 0.5 的整数倍');
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 越界输入 101：change 后回退且零 emit，范围错误提示可见
     53|     const error = wrapper.find('.field-error');
     54|     expect(error.exists()).toBe(true);
     55|     expect(error.text()).toContain('请输入 0 到 100 之间的值');
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 空串输入：change 后回退且零 emit，错误提示为 0.5 倍数
     70|     const error = wrapper.find('.field-error');
     71|     expect(error.exists()).toBe(true);
     72|     expect(error.text()).toContain('请输入 0.5 的整数倍');
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非数字输入 abc：change 后回退且零 emit，错误提示为 0.5 倍数
     87|     const error = wrapper.find('.field-error');
     88|     expect(error.exists()).toBe(true);
     89|     expect(error.text()).toContain('请输入 0.5 的整数倍');
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 回车 keyup 不触发提交
AssertionError: expected [ [ 2.5 ] ] to be undefined
- Expected:
【输出末尾】
[
  [
    2.5,
  ],
]

 ❯ src/components/form/HalfStepInput.spec.ts:115:50
    113|     await input.trigger('keyup', { key: 'Enter' });
    114|
    115|     expect(wrapper.emitted('update:modelValue')).toBeUndefined();
       |                                                  ^
    116|   });
    117| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[6/6]⎯
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "HalfStepInput.vue 模板仍绑定 @blur=\"commit\"，导致合法输入 emit 两次、非法输入错误提示被第二次 commit 清空，6 个测试失败；需删除 @blur 绑定并确保非法回退后错误提示保留。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}
- 第 1 轮：{"verdict": "needs_changes", "summary": "HalfStepInput.vue 模板仍同时绑定 @change 和 @blur 提交，导致合法输入 emit 两次、非法输入错误提示被第二次 commit 清空，6 个测试失败；需删除 @blur 提交绑定并确保非法回退后错误提示保留。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}
- 第 2 轮：{"verdict": "needs_changes", "summary": "HalfStepInput.vue 模板仍同时绑定 @change 和 @blur 提交，导致合法输入 emit 两次、非法输入错误提示被第二次 commit 清空，6 个测试失败；需按最新诊断删除 @blur 提交。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}

## 改动文件
```
apps/web/src/components/form/HalfStepInput.spec.ts | 117 +++++++++++++++++
 apps/web/src/components/form/HalfStepInput.vue     | 140 +++++++++++++++++++++
 2 files changed, 257 insertions(+)
```
