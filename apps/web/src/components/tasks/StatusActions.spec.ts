import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import StatusActions from './StatusActions.vue';
import { useSessionStore } from '../../stores/session';

function mountWithPermissions(
  status: string,
  progress: number,
  permissions: string[],
) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(StatusActions, {
    props: { status, progress },
    global: { plugins: [pinia] },
  });
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('task actions', () => {
  it('draft/todo 显示开始，不显示提交验收', () => {
    for (const status of ['draft', 'todo']) {
      const wrapper = mountWithPermissions(status, 0, ['task.progress']);
      expect(wrapper.text()).toContain('开始');
      expect(wrapper.text()).not.toContain('提交验收');
    }
  });

  it('active 显示进度/阻塞/取消，不显示开始/提交验收', () => {
    const active = mountWithPermissions('active', 40, ['task.progress']);
    expect(active.text()).toContain('更新进度');
    expect(active.text()).toContain('阻塞');
    expect(active.text()).toContain('取消任务');
    expect(active.text()).not.toContain('开始');
    expect(active.text()).not.toContain('提交验收');
  });

  it('blocked 显示进度/取消，不显示阻塞/提交验收/开始', () => {
    const blocked = mountWithPermissions('blocked', 100, ['task.progress']);
    expect(blocked.text()).toContain('更新进度');
    expect(blocked.text()).toContain('取消任务');
    expect(blocked.text()).not.toContain('阻塞');
    expect(blocked.text()).not.toContain('提交验收');
    expect(blocked.text()).not.toContain('开始');
  });

  it('pending/accepted/cancelled 不显示操作', () => {
    for (const status of ['pending', 'accepted', 'cancelled']) {
      const wrapper = mountWithPermissions(status, 100, ['task.progress']);
      expect(wrapper.text()).toBe('');
    }
  });

  it('无 task.progress 权限时不显示操作区', () => {
    const wrapper = mountWithPermissions('active', 100, ['mywork.view']);
    expect(wrapper.text()).toBe('');
  });
});
