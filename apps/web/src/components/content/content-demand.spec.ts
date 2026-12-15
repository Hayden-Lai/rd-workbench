import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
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

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import { confirmAction, confirmDanger } from '../../utils/confirm';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
const mockedCreate = vi.mocked(createContentDemand);
const mockedWithdraw = vi.mocked(withdrawContentDemand);
const mockedClaim = vi.mocked(claimContentDemand);
const mockedDelete = vi.mocked(deleteContentDemand);
const mockedConfirmAction = vi.mocked(confirmAction);
const mockedConfirmDanger = vi.mocked(confirmDanger);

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

function mountView(roles: RoleCode[], permissions: string[]) {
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
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes(text));
}

function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(
    document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}

afterEach(() => {
  document.body.replaceChildren();
});

beforeEach(() => {
  vi.resetAllMocks();
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedDelete.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  mockedConfirmDanger.mockResolvedValue(false);
});

describe('content demand actions', () => {
  it('销售/经理/工程师按权限显示操作，提交人看不到评估', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const sales = mountView(['sales_ops'], ['content.request.create']);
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
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('产品介绍文章');

    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    await flushPromises();
    expect(mockedWithdraw).toHaveBeenCalledWith(1);

    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const engineer = mountView(['engineer'], ['content.request.claim']);
    await flushPromises();
    await buttonByText(engineer, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();

    await wrapper.find('input[placeholder="请输入标题"]').setValue('新需求标题');
    await wrapper.find('input[placeholder="请输入目标受众"]').setValue('目标受众');
    await wrapper.find('input[placeholder="请选择日期"]').setValue('2027-01-01');

    await buttonByText(wrapper, '提交')?.trigger('click');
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
    const empty = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(empty.text()).toContain('暂无内容需求');

    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['sales_ops'], ['content.request.create']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['sales_ops'], ['content.request.create']);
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

describe('content demand view', () => {
  it('状态列显示中文标签', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'executing' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('执行中');
    expect(wrapper.text()).not.toContain('EXECUTING');
  });

  it('删除操作需要二次确认', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('删除确认后执行删除', async () => {
    mockedConfirmDanger.mockResolvedValue(true);
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(1);
  });

  it('撤回操作需要确认', async () => {
    mockedConfirmAction.mockResolvedValue(false);
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmAction).toHaveBeenCalled();
    expect(mockedWithdraw).not.toHaveBeenCalled();
  });

  it('更多菜单包含次要操作', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], [
      'content.request.assign',
      'content.request.claim',
    ]);
    await flushPromises();
    expect(buttonByText(wrapper, '指派')).toBeDefined();
    expect(buttonByText(wrapper, '更多')).toBeDefined();
    await buttonByText(wrapper, '更多')?.trigger('click');
    await flushPromises();
    expect(dropdownItemByText('认领')).not.toBeNull();
  });

  it('类型下拉包含全部 6 个选项', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();
    await wrapper.find('.el-select').trigger('click');
    await flushPromises();
    const text = document.body.textContent ?? '';
    expect(text).toContain('文档');
    expect(text).toContain('视频');
    expect(text).toContain('课程');
    expect(text).toContain('案例');
    expect(text).toContain('白皮书');
    expect(text).toContain('其他');
  });
});

describe('content demand status case-insensitive', () => {
  it('大写状态显示中文且操作按钮与小写状态一致', async () => {
    const executing = {
      ...demand(),
      status: 'EXECUTING' as unknown as ContentDemand['status'],
    };
    const claimed = {
      ...demand({ id: 2, demandNo: 'CD-20261214-0002' }),
      status: 'CLAIMED' as unknown as ContentDemand['status'],
    };
    mockedList.mockResolvedValue({
      items: [executing, claimed],
      page: 1,
      pageSize: 20,
      total: 2,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('执行中');
    expect(wrapper.text()).toContain('已认领');
    expect(wrapper.text()).not.toContain('EXECUTING');
    expect(wrapper.text()).not.toContain('CLAIMED');
    expect(buttonByText(wrapper, '认领')).toBeUndefined();
    expect(buttonByText(wrapper, '撤回')).toBeUndefined();
    expect(buttonByText(wrapper, '更多')).toBeUndefined();
  });
});
