import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import NotificationItem from './NotificationItem.vue';
import type { NotificationItem as NotificationRow } from '../../api/notifications';

const item: NotificationRow = {
  id: '9',
  event: 'evidence.reminder',
  title: '证据提醒',
  body: '请尽快提交证据',
  link: null,
  readAt: null,
  createdAt: '2026-12-13T02:00:00Z',
};

function mountItem(props: { notification: NotificationRow }) {
  return mount(NotificationItem, {
    props,
    global: { plugins: [ElementPlus] },
  });
}

describe('NotificationItem', () => {
  it('未读样式与点击 emit read', async () => {
    const wrapper = mountItem({ notification: item });
    expect(wrapper.classes()).toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(true);
    expect(wrapper.text()).toContain('证据提醒');
    expect(wrapper.text()).toContain('2026-12-13 10:00');

    await wrapper.find('.notification-item').trigger('click');
    expect(wrapper.emitted('read')?.[0]).toEqual(['9']);
  });

  it('已读不显示未读标记', () => {
    const wrapper = mountItem({
      notification: { ...item, readAt: '2026-12-13T03:00:00Z' },
    });
    expect(wrapper.classes()).not.toContain('notification-item--unread');
    expect(wrapper.find('.notification-dot').exists()).toBe(false);
  });
});
