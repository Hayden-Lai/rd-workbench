import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import HalfStepInput from './HalfStepInput.vue';

/**
 * 模拟用户输入：只派发 input 事件。
 * 注意：VTU 的 setValue() 会同时派发 input 与 change，不适合用来验证
 * 「change 只提交一次」的语义，这里直接写 DOM 值后触发 input。
 */
async function type(input: ReturnType<ReturnType<typeof mount>['find']>, value: string) {
  (input.element as HTMLInputElement).value = value;
  await input.trigger('input');
}

describe('half step input', () => {
  it('合法输入 2.5：change 后仅 emit 一次，blur 不重复提交', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '2.5');
    await input.trigger('change');
    await input.trigger('blur');

    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeDefined();
    if (emitted) {
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual([2.5]);
    }
  });

  it('非法输入 2.3：change 后回退且零 emit，错误提示可见', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '2.3');
    await input.trigger('change');
    await input.trigger('blur');

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe('2');
    const error = wrapper.find('.field-error');
    expect(error.exists()).toBe(true);
    expect(error.text()).toContain('请输入 0.5 的整数倍');
  });

  it('越界输入 101：change 后回退且零 emit，范围错误提示可见', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '101');
    await input.trigger('change');
    await input.trigger('blur');

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe('2');
    const error = wrapper.find('.field-error');
    expect(error.exists()).toBe(true);
    expect(error.text()).toContain('请输入 0 到 100 之间的值');
  });

  it('空串输入：change 后回退且零 emit，错误提示为 0.5 倍数', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '');
    await input.trigger('change');
    await input.trigger('blur');

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe('2');
    const error = wrapper.find('.field-error');
    expect(error.exists()).toBe(true);
    expect(error.text()).toContain('请输入 0.5 的整数倍');
  });

  it('非数字输入 abc：change 后回退且零 emit，错误提示为 0.5 倍数', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, 'abc');
    await input.trigger('change');
    await input.trigger('blur');

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe('2');
    const error = wrapper.find('.field-error');
    expect(error.exists()).toBe(true);
    expect(error.text()).toContain('请输入 0.5 的整数倍');
  });

  it('输入与当前 modelValue 相同：零次 emit', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '2');
    await input.trigger('change');
    await input.trigger('blur');

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect((input.element as HTMLInputElement).value).toBe('2');
  });

  it('回车 keyup 不触发提交', async () => {
    const wrapper = mount(HalfStepInput, {
      props: { modelValue: 2 },
    });
    const input = wrapper.find('input');

    await type(input, '2.5');
    await input.trigger('keyup', { key: 'Enter' });

    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
