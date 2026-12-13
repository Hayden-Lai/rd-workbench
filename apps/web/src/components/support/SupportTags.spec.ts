import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SupportStatusTag from './SupportStatusTag.vue';
import SupportPriorityTag from './SupportPriorityTag.vue';
import SupportTierTag from './SupportTierTag.vue';

describe('support tags', () => {
  it('状态/优先级/档位文案与颜色正确', () => {
    const status = mount(SupportStatusTag, {
      props: { status: 'pending_evaluation' },
    });
    expect(status.text()).toBe('待评估');
    expect(status.find('.tag').classes()).not.toContain('tag-danger');

    const closed = mount(SupportStatusTag, { props: { status: 'closed' } });
    expect(closed.text()).toBe('已关闭');
    expect(closed.find('.tag').classes()).toContain('tag-success');

    const p0 = mount(SupportPriorityTag, { props: { priority: 'P0' } });
    expect(p0.text()).toBe('P0');
    expect(p0.find('.tag').classes()).toContain('tag-danger');

    const p2 = mount(SupportPriorityTag, { props: { priority: 'P2' } });
    expect(p2.find('.tag').classes()).toContain('tag-primary');

    const s1 = mount(SupportTierTag, { props: { tier: 'S1' } });
    expect(s1.text()).toBe('S1');
    expect(s1.find('.tag').classes()).toContain('tag-danger');

    const project = mount(SupportTierTag, { props: { tier: 'PROJECT' } });
    expect(project.text()).toBe('项目支持');
    expect(project.find('.tag').classes()).toContain('tag-info');
  });
});
