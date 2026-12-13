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
  it('active 显示进度/阻塞/取消，进度 100 显示提交验收', () => {
    const active = mountWithPermissions('active', 40, ['task.create']);
    expect(active.text()).toContain('更新进度');
    expect(active.text()).toContain('阻塞');
    expect(active.text()).toContain('取消任务');
    expect(active.text()).not.toContain('提交验收');

    const done = mountWithPermissions('active', 100, ['task.create']);
    expect(done.text()).toContain('提交验收');
  });

  it('blocked 显示进度/提交验收/取消，不显示阻塞', () => {
    const blocked = mountWithPermissions('blocked', 100, ['task.create']);
    expect(blocked.text()).toContain('更新进度');
    expect(blocked.text()).toContain('提交验收');
    expect(blocked.text()).toContain('取消任务');
    expect(blocked.text()).not.toContain('阻塞');
  });

  it('pending/accepted/cancelled 不显示操作', () => {
    for (const status of ['pending', 'accepted', 'cancelled']) {
      const wrapper = mountWithPermissions(status, 100, ['task.create']);
      expect(wrapper.text()).toBe('');
    }
  });

  it('无 task.create 权限时不显示操作区', () => {
    const wrapper = mountWithPermissions('active', 100, ['mywork.view']);
    expect(wrapper.text()).toBe('');
  });
});
