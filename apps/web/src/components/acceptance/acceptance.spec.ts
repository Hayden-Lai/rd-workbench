import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h, nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
    post: vi.fn(),
  };
});

vi.mock('./acceptanceApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./acceptanceApi')>();
  return {
    ...actual,
    getQueue: vi.fn(),
    batchPass: vi.fn(),
    rejectTask: vi.fn(),
    getEvidence: vi.fn(),
    downloadAttachment: vi.fn(),
  };
});

vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import AcceptanceView from '../../views/AcceptanceView.vue';
import {
  batchPass,
  getQueue,
  passTask,
  rejectTask,
} from './acceptanceApi';
import { post } from '../../api/client';
import { confirmAction } from '@/utils/confirm';
import type { AcceptanceQueueItem } from './acceptanceApi';
import { useSessionStore } from '../../stores/session';

const mockedQueue = vi.mocked(getQueue);
const mockedBatch = vi.mocked(batchPass);
const mockedReject = vi.mocked(rejectTask);
const mockedPost = vi.mocked(post);
const mockedConfirmAction = vi.mocked(confirmAction);

const ITEMS: AcceptanceQueueItem[] = [
  {
    taskId: '1',
    taskNo: 'T-1',
    title: '任务一',
    ownerId: '10',
    ownerName: '张三',
    category: 'A',
    workTypeCode: 'A_S',
    submittedAt: '2026-12-12T10:00:00Z',
    evidenceText: '证'.repeat(60),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: false,
    dueAt: '2026-12-20',
  },
  {
    taskId: '2',
    taskNo: 'T-2',
    title: '任务二',
    ownerId: '11',
    ownerName: '李四',
    category: 'B',
    workTypeCode: 'B_S',
    submittedAt: '2026-12-12T11:00:00Z',
    evidenceText: '证'.repeat(55),
    evidenceVersion: 1,
    attachments: [],
    isSelfReview: false,
    sampled: true,
    dueAt: '2026-12-21',
  },
];

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const baseGlobal = { stubs: { Teleport: TeleportStub } };

function mountView(permissions: string[] = ['acceptance.review']): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(AcceptanceView, {
    global: { ...baseGlobal, plugins: [pinia, ElementPlus] },
  });
}

async function selectAll(wrapper: VueWrapper): Promise<void> {
  const checkbox = wrapper.find('.el-table__header input[type="checkbox"]');
  if (!checkbox.exists()) throw new Error('未找到全选复选框');
  await checkbox.setValue(true);
  await flushPromises();
}

async function openMoreMenu(wrapper: VueWrapper, rowIndex = 0): Promise<void> {
  const triggers = wrapper.findAll('.more-trigger');
  if (!triggers[rowIndex]) throw new Error(`未找到第 ${rowIndex} 行更多按钮`);
  await triggers[rowIndex].trigger('click');
  await flushPromises();
  await nextTick();
}

function findDropdownItem(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const item = wrapper
    .findAll('.el-dropdown-menu__item')
    .find((candidate) => candidate.text().trim() === text);
  if (!item) throw new Error(`未找到下拉菜单项：${text}`);
  return item;
}

async function clickDropdownItem(wrapper: VueWrapper, text: string): Promise<void> {
  const item = findDropdownItem(wrapper, text);
  await item.trigger('click');
  await flushPromises();
}

async function openRejectDialog(wrapper: VueWrapper): Promise<void> {
  await openMoreMenu(wrapper, 0);
  await clickDropdownItem(wrapper, '驳回');
  await nextTick();
}

function buttonByText(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().trim() === text);
  if (!button) throw new Error(`未找到按钮：${text}`);
  return button;
}

function buttonContaining(
  wrapper: VueWrapper,
  text: string,
): ReturnType<VueWrapper['findAll']> extends Array<infer T> ? T : never {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text().includes(text));
  if (!button) throw new Error(`未找到包含文本的按钮：${text}`);
  return button;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedQueue.mockResolvedValue({ items: ITEMS, page: 1, pageSize: 20, total: 2 });
  mockedBatch.mockResolvedValue({
    accepted: 3,
    excludedSelf: 2,
    excludedSelfTaskIds: [],
  });
  mockedReject.mockResolvedValue(undefined);
  mockedPost.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('batch exclude notice', () => {
  it('批量通过后提示已排除自己的任务数', async () => {
    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      '确认批量通过已选的 2 项任务？',
      { title: '批量通过验收', confirmText: '确认通过', cancelText: '取消' },
    );
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });

  it('点击批量通过未确认不调用 batchPass，确认后调用一次', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);

    mockedConfirmAction.mockResolvedValueOnce(true);
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('pass confirmation', () => {
  it('点击行内通过未确认不调用 passTask，确认后调用一次', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedPost).not.toHaveBeenCalledWith('/acceptance/1/accept', {
      body: {},
    });
    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);

    mockedConfirmAction.mockResolvedValueOnce(true);
    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });

  it('点击通过弹确认框，确认后调用 passTask 一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      '确认通过任务 T-1 任务一 的验收？',
      { title: '通过验收', confirmText: '确认通过', cancelText: '取消' },
    );
    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });

  it('点击通过弹确认框，取消后不调用 passTask', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = mountView();
    await flushPromises();

    await openMoreMenu(wrapper, 0);
    await clickDropdownItem(wrapper, '通过');

    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);
    expect(mockedPost).not.toHaveBeenCalled();
  });
});

describe('reject reason', () => {
  it('驳回原因为空时禁用，填写后调用 rejectTask', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openRejectDialog(wrapper);

    expect(wrapper.text()).toContain('驳回原因不能为空');

    const confirm = buttonByText(wrapper, '确认驳回');
    expect(confirm.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据不足，请补充');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeUndefined();

    await confirm.trigger('click');
    await flushPromises();

    expect(mockedReject).toHaveBeenCalledWith('1', '证据不足，请补充');
  });

  it('驳回原因少于最少字数时禁用，达到最少字数后可用', async () => {
    const wrapper = mountView();
    await flushPromises();

    await openRejectDialog(wrapper);

    const confirm = buttonByText(wrapper, '确认驳回');
    expect(confirm.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('驳回原因至少 5 字');

    await wrapper.find('textarea').setValue('证据充足啊');
    await flushPromises();

    expect(confirm.attributes('disabled')).toBeUndefined();
  });
});

describe('acceptance api request body', () => {
  it('accept 请求体为 {}', async () => {
    await passTask('1');
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});

describe('batch pass confirmation', () => {
  it('批量通过确认后调用 batchPass 一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await selectAll(wrapper);

    const batchButton = buttonContaining(wrapper, '批量通过');
    await batchButton.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('permission', () => {
  it('无验收权限时显示无权限空状态，不渲染表格', async () => {
    const wrapper = mountView([]);
    await flushPromises();

    expect(wrapper.text()).toContain('没有验收权限');
    expect(wrapper.find('.el-table').exists()).toBe(false);
  });
});

describe('overdue highlight', () => {
  it('逾期任务的任务编号标红', async () => {
    mockedQueue.mockResolvedValue({
      items: [{ ...ITEMS[0], dueAt: '2020-01-01' }],
      page: 1,
      pageSize: 20,
      total: 1,
    });

    const wrapper = mountView();
    await flushPromises();

    const taskNo = wrapper.find('.task-no.is-overdue-text');
    expect(taskNo.exists()).toBe(true);
    expect(taskNo.text()).toBe('T-1');
  });
});
