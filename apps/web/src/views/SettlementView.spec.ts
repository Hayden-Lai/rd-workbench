import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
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

vi.mock('../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from './SettlementView.vue';
import {
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../api/settlement';
import type { SettlementBatch, SettlementRow } from '../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedPublish = vi.mocked(publishSettlement);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROW: SettlementRow = {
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
};

function buildMonth(anchor: string, offset: number): string {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  const date = new Date(year, monthIndex - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
const PREVIOUS_MONTH = buildMonth(CURRENT_MONTH, -1);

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

async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
  if (!datePicker.exists()) {
    throw new Error('日期选择器不存在');
  }

  datePicker.vm.$emit('update:modelValue', value);
  await nextTick();
  datePicker.vm.$emit('change', value);
  await flushPromises();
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
  mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });
  mockedGenerate.mockResolvedValue(undefined);
  mockedPublish.mockResolvedValue(undefined);
  mockedEnsurePeriod.mockResolvedValue({
    id: 9,
    month: CURRENT_MONTH,
    status: 'active',
    created: true,
  });
});

describe('settlement view', () => {
  it('选月后用解析出的数字 id 调 getSettlement', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: month === '2026-12' ? 7 : 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    await selectMonth(wrapper, '2026-12');

    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(7);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(7);
  });

  it('期间不存在时不显示生成/检查/发布按钮', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    const operationButtons = wrapper
      .findAll('.el-button')
      .filter((button) =>
        ['生成草稿', '检查异常', '发布'].includes(button.text().trim()),
      );

    expect(operationButtons.length).toBe(0);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('有 config.admin 时创建期间后重新加载', async () => {
    let periodCreated = false;
    mockedGetPeriod.mockImplementation(async (month) => {
      if (!periodCreated) return null;
      return { id: 9, month, status: 'active' };
    });
    mockedGet.mockResolvedValue({ batch: { ...BATCH, periodId: 9 }, rows: [] });

    const wrapper = mountView([
      'settlement.view',
      'settlement.publish',
      'config.admin',
    ]);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    await selectMonth(wrapper, '2026-12');

    const create = buttonByText(wrapper, '创建期间');
    expect(create).toBeDefined();

    periodCreated = true;
    await create?.trigger('click');
    await flushPromises();

    expect(mockedEnsurePeriod).toHaveBeenCalledWith('2026-12');
    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(9);
  });
});

describe('settlement view default month', () => {
  it('当月无数据回溯到上月', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => {
      if (month === CURRENT_MONTH) {
        return { id: 1, month, status: 'active' };
      }
      if (month === PREVIOUS_MONTH) {
        return { id: 2, month, status: 'active' };
      }
      return null;
    });

    mockedGet.mockImplementation(async (periodId: number) => {
      if (periodId === 2) {
        return {
          batch: { ...BATCH, periodId: 2 },
          rows: [ROW],
        };
      }
      return {
        batch: { ...BATCH, periodId: 1 },
        rows: [],
      };
    });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(mockedGet.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(wrapper.text()).toContain(PREVIOUS_MONTH);
    expect(wrapper.text()).not.toContain('暂无结算行');
  });

  it('全部无数据显示当月空状态', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(12);
    expect(wrapper.text()).toContain(CURRENT_MONTH);
    expect(wrapper.text()).toContain('该月期间尚未创建');
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('手动选月份后不回溯', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 101,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const periodCalls = mockedGetPeriod.mock.calls.length;
    const settlementCalls = mockedGet.mock.calls.length;
    expect(periodCalls).toBeGreaterThanOrEqual(1);

    await selectMonth(wrapper, '2026-10');

    expect(mockedGetPeriod.mock.calls.length).toBe(periodCalls + 1);
    expect(mockedGet.mock.calls.length).toBe(settlementCalls + 1);
    expect(wrapper.text()).toContain('2026-10');
  });
});

describe('settlement view publish confirmation', () => {
  it('发布需要二次确认', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedPublish).not.toHaveBeenCalled();
  });

  it('确认后发布成功', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(true);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');
  });
});
