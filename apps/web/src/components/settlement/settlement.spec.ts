import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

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
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedCheck = vi.mocked(checkSettlement);
const mockedPublish = vi.mocked(publishSettlement);
const mockedNewVersion = vi.mocked(createNewVersion);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);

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

function mountView(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(SettlementView, { global: { plugins: [pinia] } });
}

async function renderView(permissions: string[]) {
  const wrapper = mountView(permissions);
  const input = wrapper.get('input[type="month"]');
  await input.setValue('2026-12');
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: '2026-12',
    status: 'active',
  });
  mockedEnsurePeriod.mockResolvedValue({
    id: 1,
    month: '2026-12',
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
    const wrapper = await renderView(['settlement.view', 'settlement.publish']);

    await buttonByText(wrapper, '生成草稿')?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '检查异常')?.trigger('click');
    await flushPromises();
    expect(mockedCheck).toHaveBeenCalledWith(1);
    expect(wrapper.text()).toContain('无异常');

    await buttonByText(wrapper, '发布')?.trigger('click');
    await flushPromises();
    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(wrapper.text()).toContain('发布成功');
  });

  it('组长看不到发布按钮', async () => {
    const wrapper = await renderView(['settlement.view']);
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });
});

describe('settlement readonly', () => {
  it('发布后行只读，修改入口生成新版本', async () => {
    mockedGet.mockResolvedValue({
      batch: { ...DRAFT_BATCH, status: 'published', publishedAt: '2026-12-14T10:00:00Z' },
      rows: ROWS,
    });
    const wrapper = await renderView(['settlement.view', 'settlement.publish']);

    expect(wrapper.text()).toContain('已发布');
    expect(wrapper.findAll('button').some((button) => button.text().includes('编辑'))).toBe(false);

    await buttonByText(wrapper, '生成新版本')?.trigger('click');
    await flushPromises();
    expect(mockedNewVersion).toHaveBeenCalledWith(1);
    expect(wrapper.text()).toContain('新版本已生成');
  });
});
