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
