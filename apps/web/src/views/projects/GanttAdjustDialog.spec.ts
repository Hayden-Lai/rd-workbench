import { afterEach, describe, expect, it } from 'vitest';
import {
  DOMWrapper,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import GanttAdjustDialog from './GanttAdjustDialog.vue';

interface MountOverrides {
  modelValue?: boolean;
  task?: {
    id: number;
    title: string;
    startDate: string;
    dueDate: string;
  } | null;
  mode?: 'adjust' | 'request';
  newStartDate?: string;
  newDueDate?: string;
}

const mountedWrappers: VueWrapper[] = [];

function mountDialog(overrides: MountOverrides = {}) {
  const wrapper = mount(GanttAdjustDialog, {
    attachTo: document.body,
    props: {
      modelValue: true,
      task: {
        id: 100,
        title: '实现登录接口',
        startDate: '2025-01-01',
        dueDate: '2025-01-15',
      },
      mode: 'adjust',
      newStartDate: '2025-03-05',
      newDueDate: '2025-03-14',
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

function bodyTextarea(): DOMWrapper<HTMLTextAreaElement> {
  const textarea = document.body.querySelector('textarea');
  if (!textarea) throw new Error('未找到原因输入框');
  return new DOMWrapper(textarea);
}

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('GanttAdjustDialog', () => {
  it('mode=adjust 时标题为调整周期', async () => {
    mountDialog({ mode: 'adjust' });
    await nextTick();

    expect(document.body.textContent).toContain('调整周期');
  });

  it('mode=request 时标题为申请周期变更', async () => {
    mountDialog({ mode: 'request' });
    await nextTick();

    expect(document.body.textContent).toContain('申请周期变更');
  });

  it('原因少于 20 字时确认按钮禁用并显示还需 N 字', async () => {
    mountDialog({ mode: 'request' });
    await nextTick();

    await bodyTextarea().setValue('测试原因');
    await nextTick();

    const confirmButton = bodyButton('提交申请');

    expect(confirmButton.element.disabled).toBe(true);
    expect(document.body.textContent).toContain('还需 16 字');
  });

  it('原因达到 20 字时确认按钮可用', async () => {
    mountDialog({ mode: 'adjust' });
    await nextTick();

    await bodyTextarea().setValue(
      '这是一段足够长的周期变更原因说明文字内容',
    );
    await nextTick();

    const confirmButton = bodyButton('确认调整');

    expect(confirmButton.element.disabled).toBe(false);
    expect(document.body.textContent).not.toContain('还需');
  });

  it('点击确认触发 confirm 事件', async () => {
    const wrapper = mountDialog({ mode: 'adjust' });
    await nextTick();

    const reason = '这是一段足够长的周期变更原因说明文字内容';
    await bodyTextarea().setValue(reason);
    await nextTick();

    await bodyButton('确认调整').trigger('click');

    expect(wrapper.emitted('confirm')?.[0]).toEqual([{ reason }]);
  });

  it('点击取消触发 cancel 事件', async () => {
    const wrapper = mountDialog({ mode: 'request' });
    await nextTick();

    await bodyButton('取消').trigger('click');

    expect(wrapper.emitted('cancel')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false]);
  });
});
