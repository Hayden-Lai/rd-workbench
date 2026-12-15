import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    },
  };
});

vi.mock('../../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from '../../views/SettlementView.vue';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../../api/settlement';
import type { SettlementBatch, SettlementRow } from '../../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../../api/period';
import { confirmDanger } from '../../utils/confirm';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedCheck = vi.mocked(checkSettlement);
const mockedPublish = vi.mocked(publishSettlement);
const mockedNewVersion = vi.mocked(createNewVersion);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const DRAFT_BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROWS: SettlementRow[] = [
  {
    id: 1,
    batchId: 1,
    userId: 7,
    aPoints: 46,
    bPoints: 7,
    cPoints: 8,
    dPoints: 3,
    totalPoints: 64,
    aRate: 100,
    aShare: 71.9,
    feedback: 'normal',
    kpiRaw: 64,
    kpiCapped: 64,
    kpiScore: 64,
    ruleVersionNo: '3',
  },
];

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

enableAutoUnmount(afterEach);

function mountView(permissions: string[]): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });

  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function renderView(permissions: string[]): Promise<VueWrapper> {
  const wrapper = mountView(permissions);
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-button')
    .find((button) => button.text().trim() === text);
}

function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('click');
  await flushPromises();
  // el-dropdown 的菜单项在点击后才异步渲染，等待真实延迟后 flushPromises 确保 DOM 就绪。
  await new Promise((resolve) => setTimeout(resolve, 400));
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
  mockedEnsurePeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
    created: false,
  });
  mockedGet.mockResolvedValue({ batch: DRAFT_BATCH, rows: ROWS });
  mockedGenerate.mockResolvedValue(undefined);
  mockedCheck.mockResolvedValue({ blocked: false });
  mockedPublish.mockResolvedValue(undefined);
  mockedNewVersion.mockResolvedValue(undefined);
});

describe('settlement actions', () => {
  it('生成草稿→检查异常→发布流程', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(1);

    await openMoreMenu(wrapper);
    const check = dropdownItemByText(wrapper, '检查异常');
    expect(check).toBeDefined();
    await check?.trigger('click');
    await flushPromises();
    expect(mockedCheck).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('检查完成，无异常');

    mockedConfirmDanger.mockResolvedValue(true);
    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();
    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');
  });

  it('组长看不到发布按钮', async () => {
    const wrapper = await renderView(['settlement.view']);
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });
});

describe('settlement readonly', () => {
  it('发布后行只读，修改入口生成新版本', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(wrapper.text()).toContain('已发布');
    expect(
      wrapper.findAll('.el-button').some((button) => button.text().includes('编辑')),
    ).toBe(false);

    const newVersion = buttonByText(wrapper, '生成新版本');
    expect(newVersion).toBeDefined();
    await newVersion?.trigger('click');
    await flushPromises();

    expect(mockedNewVersion).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('新版本已生成');
  });
});

describe('settlement actions element plus', () => {
  it('草稿状态显示发布主按钮和更多菜单', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '发布')).toBeDefined();

    await openMoreMenu(wrapper);
    expect(dropdownItemByText(wrapper, '生成草稿')).toBeDefined();
    expect(dropdownItemByText(wrapper, '检查异常')).toBeDefined();
  });

  it('已发布状态显示生成新版本主按钮', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '生成新版本')).toBeDefined();
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });

  it('无权限时操作按钮隐藏', async () => {
    const wrapper = await renderView(['settlement.view']);

    expect(buttonByText(wrapper, '发布')).toBeUndefined();
    expect(buttonByText(wrapper, '生成新版本')).toBeUndefined();
    expect(buttonByText(wrapper, '更多')).toBeUndefined();
  });
});
