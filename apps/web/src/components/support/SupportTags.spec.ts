import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import SupportStatusTag from './SupportStatusTag.vue';
import SupportPriorityTag from './SupportPriorityTag.vue';
import SupportTierTag from './SupportTierTag.vue';

describe('support tags', () => {
  it('状态/优先级/档位文案与颜色正确', () => {
    const status = mount(SupportStatusTag, {
      props: { status: 'pending_evaluation' },
      global: { plugins: [ElementPlus] },
    });
    expect(status.text()).toBe('待评估');
    expect(status.find('.el-tag').classes()).toContain('el-tag--info');

    const closed = mount(SupportStatusTag, {
      props: { status: 'closed' },
      global: { plugins: [ElementPlus] },
    });
    expect(closed.text()).toBe('已关闭');
    expect(closed.find('.el-tag').classes()).toContain('el-tag--success');

    const p0 = mount(SupportPriorityTag, {
      props: { priority: 'P0' },
      global: { plugins: [ElementPlus] },
    });
    expect(p0.text()).toBe('P0');
    expect(p0.find('.el-tag').classes()).toContain('el-tag--danger');

    const p2 = mount(SupportPriorityTag, {
      props: { priority: 'P2' },
      global: { plugins: [ElementPlus] },
    });
    expect(p2.find('.el-tag').classes()).toContain('el-tag--primary');

    const s1 = mount(SupportTierTag, {
      props: { tier: 'S1' },
      global: { plugins: [ElementPlus] },
    });
    expect(s1.text()).toBe('S1');
    expect(s1.find('.el-tag').classes()).toContain('el-tag--danger');

    const project = mount(SupportTierTag, {
      props: { tier: 'PROJECT' },
      global: { plugins: [ElementPlus] },
    });
    expect(project.text()).toBe('项目支持');
    expect(project.find('.el-tag').classes()).toContain('el-tag--info');
  });
});
