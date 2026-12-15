import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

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

import AcceptanceView from '../../views/AcceptanceView.vue';
import {
  batchPass,
  getQueue,
  passTask,
  rejectTask,
} from './acceptanceApi';
import { post } from '../../api/client';
import type { AcceptanceQueueItem } from './acceptanceApi';
import { useSessionStore } from '../../stores/session';

const mockedQueue = vi.mocked(getQueue);
const mockedBatch = vi.mocked(batchPass);
const mockedReject = vi.mocked(rejectTask);
const mockedPost = vi.mocked(post);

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

const global = { stubs: { Teleport: TeleportStub } };

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions: ['acceptance.review'] });
  return mount(AcceptanceView, { global: { ...global, plugins: [pinia] } });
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
});

describe('batch exclude notice', () => {
  it('批量通过后提示已排除自己的任务数', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const batchButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('批量通过'));
    await batchButton?.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('确认批量通过已选的 2 项任务？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
    expect(wrapper.text()).toContain('已排除 2 项自己的任务');
  });

  it('点击批量通过未确认不调用 batchPass，确认后调用一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('input[type="checkbox"]').setValue(true);
    const batchButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('批量通过'));
    await batchButton?.trigger('click');
    await flushPromises();

    expect(mockedBatch).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('确认批量通过已选的 2 项任务？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedBatch).toHaveBeenCalledTimes(1);
    expect(mockedBatch).toHaveBeenCalledWith(['1', '2']);
  });
});

describe('pass confirmation', () => {
  it('点击行内通过未确认不调用 passTask，确认后调用一次', async () => {
    const wrapper = mountView();
    await flushPromises();

    const passButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '通过');
    expect(passButton).toBeDefined();
    await passButton?.trigger('click');
    await flushPromises();

    expect(mockedPost).not.toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
    expect(wrapper.text()).toContain('确认通过任务 T-1 任务一 的验收？');

    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认通过');
    expect(confirm).toBeDefined();
    await confirm?.trigger('click');
    await flushPromises();

    expect(mockedPost).toHaveBeenCalledTimes(1);
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});

describe('reject reason', () => {
  it('驳回原因为空时禁用，填写后调用 rejectTask', async () => {
    const wrapper = mountView();
    await flushPromises();

    const rejectButton = wrapper
      .findAll('button')
      .find((button) => button.text() === '驳回');
    await rejectButton?.trigger('click');

    expect(wrapper.text()).toContain('驳回原因不能为空');
    const confirm = wrapper
      .findAll('button')
      .find((button) => button.text() === '确认驳回');
    expect(confirm?.attributes('disabled')).toBeDefined();

    await wrapper.find('textarea').setValue('证据不足，请补充');
    expect(confirm?.attributes('disabled')).toBeUndefined();

    await confirm?.trigger('click');
    await flushPromises();
    expect(mockedReject).toHaveBeenCalledWith('1', '证据不足，请补充');
  });
});

describe('acceptance api request body', () => {
  it('accept 请求体为 {}', async () => {
    await passTask('1');
    expect(mockedPost).toHaveBeenCalledWith('/acceptance/1/accept', { body: {} });
  });
});
