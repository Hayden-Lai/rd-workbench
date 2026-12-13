import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import LockPlanButton from './LockPlanButton.vue';

describe('lock plan', () => {
  it('无阻断时可点击并触发 lock', async () => {
    const wrapper = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: false },
    });
    const button = wrapper.find('button');
    expect(button.attributes('disabled')).toBeUndefined();
    await button.trigger('click');
    expect(wrapper.emitted('lock')).toHaveLength(1);
  });

  it('有硬阻断时禁用并显示原因；loading 时禁用显示加载', () => {
    const blocked = mount(LockPlanButton, {
      props: {
        disabled: true,
        blockingReasons: ['A 类任务缺少 DoD', '跨月分摊不合法'],
        loading: false,
      },
    });
    expect(blocked.find('button').attributes('disabled')).toBeDefined();
    expect(blocked.text()).toContain('A 类任务缺少 DoD');
    expect(blocked.text()).toContain('跨月分摊不合法');

    const loading = mount(LockPlanButton, {
      props: { disabled: false, blockingReasons: [], loading: true },
    });
    expect(loading.find('button').attributes('disabled')).toBeDefined();
    expect(loading.find('button').classes()).toContain('btn-loading');
  });
});
