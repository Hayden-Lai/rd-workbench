import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SupportTimeline from './SupportTimeline.vue';
import type { SupportEvent } from '../../api/support';

const EVENT: SupportEvent = {
  id: 1,
  ticketId: 1,
  eventType: 'status_changed',
  fromStatus: 'processing',
  toStatus: 'pending_rd_acceptance',
  operatorId: 5,
  note: '内部备注：已与销售同步，可继续验收',
  createdAt: '2026-12-14T10:00:00Z',
};

function mountTimeline(isSales: boolean) {
  return mount(SupportTimeline, {
    props: {
      events: [EVENT],
      userNames: { 5: '王工' },
      isSales,
    },
  });
}

describe('SupportTimeline - 内部备注', () => {
  it('销售角色不渲染内部备注气泡', () => {
    const wrapper = mountTimeline(true);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('已与销售同步，可继续验收');
  });

  it('非销售角色渲染内部备注气泡', () => {
    const wrapper = mountTimeline(false);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('已与销售同步，可继续验收');
  });
});

describe('SupportTimeline - 空状态', () => {
  it('无事件时显示空状态', () => {
    const wrapper = mount(SupportTimeline, {
      props: { events: [], userNames: {}, isSales: false },
    });
    expect(wrapper.text()).toContain('暂无事件记录');
  });
});
