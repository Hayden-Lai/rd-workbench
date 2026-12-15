import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/suggestions', () => ({
  listSuggestions: vi.fn(),
  actOnSuggestion: vi.fn(),
}));

import SuggestionsView from '../../views/SuggestionsView.vue';
import { actOnSuggestion, listSuggestions } from '../../api/suggestions';
import type { Suggestion } from '../../api/suggestions';

const mockedList = vi.mocked(listSuggestions);
const mockedAct = vi.mocked(actOnSuggestion);

function suggestion(overrides: Partial<Suggestion> = {}): Suggestion {
  return {
    id: 'sug-1',
    source: 'rule',
    ruleCode: 'R1',
    title: '补 A 完成率',
    detail: 'A 完成率低于目标',
    confidence: 0.85,
    priority: 'P0',
    expectedPoints: 5,
    createdAt: '2026-12-14T00:00:00Z',
    link: '/my-work',
    ...overrides,
  };
}

function mountView() {
  return mount(SuggestionsView, {
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().trim() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue([suggestion()]);
  mockedAct.mockResolvedValue(undefined);
});

describe('suggestions page', () => {
  it('renders source tag and rule code', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('规则');
    expect(wrapper.text()).toContain('R1');
  });

  it('shows confidence as percentage', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('85%');
  });

  it('P0/P1 has no ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P1' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeUndefined();
  });

  it('P2/P3 shows ignore button', async () => {
    mockedList.mockResolvedValue([suggestion({ priority: 'P2' })]);
    const wrapper = mountView();
    await flushPromises();
    expect(buttonByText(wrapper, '忽略')).toBeDefined();
  });

  it('click goto calls action and navigates', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '去处理')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'goto');
    expect(pushMock).toHaveBeenCalledWith('/my-work');
  });

  it('click later calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '稍后')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'later');
  });

  it('click snooze week calls action', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '本周不再提示')?.trigger('click');
    await flushPromises();
    expect(mockedAct).toHaveBeenCalledWith('sug-1', 'snooze_week');
  });

  it('empty list shows empty state', async () => {
    mockedList.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('暂无工作建议');
  });

  it('error state shows retry', async () => {
    mockedList.mockRejectedValueOnce(new Error('boom'));
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('加载工作建议失败');

    mockedList.mockResolvedValue([suggestion()]);
    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('补 A 完成率');
  });
});
