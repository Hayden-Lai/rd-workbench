# 审核报告 TK-30c 基础组件 B-3：0.5 步进数字输入

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：2（上限 3）　本任务费用（估算）：$0.0543
- 敏感类别：无

## 最后一轮审核员结论
- verdict：**needs_changes**　组件仍同时绑定 @change 和 @blur 导致合法输入 emit 两次，且非法输入回退后 DOM 未同步，测试 5 项失败。
### P0（2）
- `apps/web/src/components/form/HalfStepInput.vue` 模板 input 上同时绑定了 @change 和 @blur，导致一次合法输入（改值后失焦）触发两次 commit，emit 两次 update:modelValue。 → 删除 @blur="commit"，只保留 @change="commit"。
- `apps/web/src/components/form/HalfStepInput.vue` 非法输入回退时只更新了 text.value 和 target.value，但未同步 DOM 的 input 元素 value，导致测试中 input.element.value 仍为非法值。 → 在 commit 的非法分支中，同时更新 text.value 和 (event.target as HTMLInputElement).value = String(props.modelValue)，确保 DOM 同步。
### P1（1）
- `apps/web/src/components/form/HalfStepInput.vue` 错误文案与任务卡要求不一致：任务卡要求「请输入 0.5 的整数倍」，但代码中使用了「请输入 0.5 的整数倍」和「请输入 0 到 100 之间的值」，测试期望「请输入 0.5 的整数倍」。 → 统一错误文案为「请输入 0.5 的整数倍」和「请输入 min 到 max 之间的值」，与测试期望一致。
### P2（0）
- 无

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
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 33ms
apps/web test:  ❯ src/components/form/HalfStepInput.spec.ts (6 tests | 5 failed) 100ms
apps/web test:    × half step input > 合法输入 2.5 只 emit 一次 update:modelValue 46ms
apps/web test:      → expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
apps/web test:    × half step input > 非法输入 2.3 不 emit 且回退到原 modelValue 27ms
apps/web test:    × half step input > 越界输入 101 不 emit 且回退到原 modelValue 6ms
apps/web test:    × half step input > 空字符串不 emit 且回退到原 modelValue 11ms
apps/web test:    × half step input > 回车不额外提交 2ms
apps/web test: ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 合法输入 2.5 只 emit 一次 update:modelValue
apps/web test: AssertionError: expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
apps/web test: - Expected
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非法输入 2.3 不 emit 且回退到原 modelValue
apps/web test: Error: Cannot call text on an empty DOMWrapper.
apps/web test:     1353|    default: throw new Error(`Cannot call ${String(prop)} on an empty $…
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 越界输入 101 不 emit 且回退到原 modelValue
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 空字符串不 emit 且回退到原 modelValue
apps/web test:  FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 回车不额外提交
apps/web test:  Test Files  1 failed | 5 passed (6)
apps/web test:       Tests  5 failed | 74 passed (79)
apps/web test: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
 ELIFECYCLE  Test failed. See above for more details.
【输出末尾】
apps/web test:      87|     const emitted = wrapper.emitted('update:modelValue');
apps/web test:      88|     expect(emitted).toHaveLength(1);
apps/web test:        |                     ^
apps/web test:      89|     expect(emitted?.[0]).toEqual([2.5]);
apps/web test:      90|   });
apps/web test: ⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯
apps/web test:  Test Files  1 failed | 5 passed (6)
apps/web test:       Tests  5 failed | 74 passed (79)
apps/web test:    Start at  00:30:08
apps/web test:    Duration  1.52s (transform 1.55s, setup 0ms, collect 2.84s, tests 686ms, environment 2.18s, prepare 480ms)
apps/web test: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
Exit status 1
 ELIFECYCLE  Test failed. See above for more details.
```
### half step input
```
【关键报错行】
 ❯ src/components/form/HalfStepInput.spec.ts (6 tests | 5 failed) 81ms
   × half step input > 合法输入 2.5 只 emit 一次 update:modelValue 48ms
     → expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
   × half step input > 非法输入 2.3 不 emit 且回退到原 modelValue 11ms
   × half step input > 越界输入 101 不 emit 且回退到原 modelValue 6ms
   × half step input > 空字符串不 emit 且回退到原 modelValue 7ms
   × half step input > 回车不额外提交 4ms
 Test Files  1 failed | 5 skipped (6)
      Tests  5 failed | 1 passed | 73 skipped (79)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests -t 'half step input'`
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 5 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 合法输入 2.5 只 emit 一次 update:modelValue
AssertionError: expected [ [ 2.5 ], [ 2.5 ] ] to have a length of 1 but got 2
- Expected
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 非法输入 2.3 不 emit 且回退到原 modelValue
Error: Cannot call text on an empty DOMWrapper.
    1353|    default: throw new Error(`Cannot call ${String(prop)} on an empty $…
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 越界输入 101 不 emit 且回退到原 modelValue
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 空字符串不 emit 且回退到原 modelValue
 FAIL  src/components/form/HalfStepInput.spec.ts > half step input > 回车不额外提交
【输出末尾】
- Expected
+ Received

- 1
+ 2

 ❯ src/components/form/HalfStepInput.spec.ts:88:21
     86|
     87|     const emitted = wrapper.emitted('update:modelValue');
     88|     expect(emitted).toHaveLength(1);
       |                     ^
     89|     expect(emitted?.[0]).toEqual([2.5]);
     90|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "组件仍同时绑定 @change 与 @blur 导致合法输入 emit 两次，非法输入回退后 DOM 未同步且错误提示元素缺失，测试 5 项失败；另有 API 侧无关测试失败需确认是否本任务引入。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}
- 第 1 轮：{"verdict": "needs_changes", "summary": "组件仍绑定 @blur 提交导致合法输入 emit 两次，且测试中「回车不额外提交」用例在 setValue 后未触发 change 却期望零 emit，与组件当前行为矛盾；需移除 @blur 并修正测试逻辑。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}
- 第 2 轮：{"verdict": "needs_changes", "summary": "组件仍同时绑定 @change 和 @blur 导致合法输入 emit 两次，且非法输入回退后 DOM 未同步，测试 5 项失败。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true, "half step input": false}, "violations": [], "scan": []}

## 改动文件
```
apps/web/src/components/form/HalfStepInput.spec.ts |  91 +++++++++++++
 apps/web/src/components/form/HalfStepInput.vue     | 141 +++++++++++++++++++++
 2 files changed, 232 insertions(+)
```
