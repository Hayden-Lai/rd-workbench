import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import DodEditor, { type DodItem } from './DodEditor.vue';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

describe('dod editor', () => {
  it('恢复模板覆盖当前条目', async () => {
    const template = [
      { deliverable: '代码', criteria: '评审通过', evidenceReq: 'PR 链接' },
    ];
    const wrapper = mount(DodEditor, {
      props: { modelValue: [] as DodItem[], template },
      global: { plugins: [ElementPlus] },
    });
    expect(wrapper.text()).toContain('暂无 DoD 条目');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === '恢复模板')
      ?.trigger('click');

    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted?.[0]?.[0]).toEqual(template);
  });

  it('逐行编辑触发 modelValue 更新', async () => {
    const wrapper = mount(DodEditor, {
      props: {
        modelValue: [{ deliverable: '代码', criteria: '通过', evidenceReq: 'PR' }],
        template: [],
      },
      global: { plugins: [ElementPlus] },
    });
    const input = wrapper.findAll('input')[0];
    await input?.setValue('新交付物');
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeTruthy();
    const next = emitted?.[0]?.[0] as DodItem[];
    expect(next[0]?.deliverable).toBe('新交付物');
  });
});
