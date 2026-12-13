import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
  getContentDemand: vi.fn(),
  createContentDemand: vi.fn(),
  updateContentDemand: vi.fn(),
  withdrawContentDemand: vi.fn(),
  reviewContentDemand: vi.fn(),
  assignContentDemand: vi.fn(),
  claimContentDemand: vi.fn(),
  confirmPublishContentDemand: vi.fn(),
  deleteContentDemand: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
const mockedCreate = vi.mocked(createContentDemand);
const mockedWithdraw = vi.mocked(withdrawContentDemand);
const mockedClaim = vi.mocked(claimContentDemand);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function demand(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'CD-20261214-0001',
    title: '产品介绍文章',
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
    submitterId: 9,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function mountActions(
  item: ContentDemand,
  userId: number,
  permissions: string[],
) {
  return mount(ContentDemandActions, {
    props: { demand: item, currentUserId: userId, permissions },
  });
}

function mountView(roles: RoleCode[], permissions: string[], items: ContentDemand[]) {
  void items;
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 9,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  return mount(ContentDemandView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
});

describe('content demand actions', () => {
  it('销售/经理/工程师按权限显示操作，提交人看不到评估', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const sales = mountView(
      ['sales_ops'],
      ['content.request.create'],
      [demand()],
    );
    await flushPromises();
    expect(buttonByText(sales, '新建内容需求')).toBeDefined();
    expect(buttonByText(sales, '评估')).toBeUndefined();
    expect(buttonByText(sales, '指派')).toBeUndefined();
    expect(buttonByText(sales, '认领')).toBeUndefined();
    expect(buttonByText(sales, '撤回')).toBeDefined();

    const manager = mountActions(demand(), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(manager, '评估')).toBeDefined();

    const pooled = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(pooled, '指派')).toBeDefined();
    expect(buttonByText(pooled, '认领')).toBeDefined();
    expect(buttonByText(pooled, '评估')).toBeUndefined();

    const engineer = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.claim',
    ]);
    expect(buttonByText(engineer, '认领')).toBeDefined();
    expect(buttonByText(engineer, '评估')).toBeUndefined();
    expect(buttonByText(engineer, '指派')).toBeUndefined();
  });

  it('列表加载、撤回、认领与新建提交', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(
      ['sales_ops'],
      ['content.request.create'],
      [demand()],
    );
    await flushPromises();
    expect(wrapper.text()).toContain('产品介绍文章');

    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    expect(mockedWithdraw).toHaveBeenCalledWith(1);

    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const engineer = mountView(
      ['engineer'],
      ['content.request.claim'],
      [demand({ status: 'pooled' })],
    );
    await flushPromises();
    await buttonByText(engineer, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();
    const inputs = wrapper.find('.content-form').findAll('input');
    await inputs[0]?.setValue('新需求标题');
    await inputs[1]?.setValue('目标受众');
    await inputs[2]?.setValue('2027-01-01');
    await wrapper.find('.content-form').trigger('submit');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '新需求标题',
        audience: '目标受众',
        expectedAt: '2027-01-01',
      }),
    );
  });

  it('空态、加载与错误', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['sales_ops'], ['content.request.create'], []);
    await flushPromises();
    expect(empty.text()).toContain('暂无内容需求');

    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['sales_ops'], ['content.request.create'], []);
    expect(loading.text()).toContain('内容需求加载中');

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['sales_ops'], ['content.request.create'], []);
    await flushPromises();
    expect(failed.text()).toContain('加载内容需求失败');
  });
});

describe('content self review hidden', () => {
  it('提交人即使有评估权限也看不到评估按钮', () => {
    const actions = mountActions(demand(), 9, [
      'content.request.review',
      'content.request.create',
    ]);
    expect(buttonByText(actions, '评估')).toBeUndefined();
  });
});
