import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';

const { chartMock, state } = vi.hoisted(() => {
  const mock = {
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  };
  return {
    chartMock: mock,
    state: { instance: mock as unknown },
  };
});

vi.mock('echarts/core', () => ({
  init: vi.fn(() => chartMock),
  getInstanceByDom: vi.fn(() => state.instance),
  use: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import * as echarts from 'echarts/core';
import EChart from './EChart.vue';
import StructureChart from './StructureChart.vue';
import BaseEmpty from '../base/BaseEmpty.vue';

const OPTION = {
  xAxis: { type: 'category', data: ['A', 'B'] },
  series: [{ type: 'bar', data: [1, 2] }],
};

beforeEach(() => {
  vi.clearAllMocks();
  state.instance = chartMock;
  chartMock.dispose.mockImplementation(() => {
    state.instance = undefined;
  });
});

describe('EChart', () => {
  it('renders container and initializes echarts', () => {
    const wrapper = mount(EChart, { props: { option: OPTION } });
    expect(wrapper.find('.echart').exists()).toBe(true);
    expect(echarts.init).toHaveBeenCalled();
    const el = wrapper.find('.echart').element as HTMLElement;
    expect(echarts.getInstanceByDom(el)).toBeDefined();
  });

  it('disposes on unmount', () => {
    const wrapper = mount(EChart, { props: { option: OPTION } });
    const el = wrapper.find('.echart').element as HTMLElement;
    wrapper.unmount();
    expect(chartMock.dispose).toHaveBeenCalled();
    expect(echarts.getInstanceByDom(el)).toBeUndefined();
  });

  it('updates option on prop change', async () => {
    const wrapper = mount(EChart, { props: { option: OPTION } });
    await wrapper.setProps({
      option: {
        xAxis: { type: 'category', data: ['C'] },
        series: [{ type: 'bar', data: [3] }],
      },
    });
    await nextTick();
    expect(chartMock.setOption).toHaveBeenCalledTimes(2);
  });

  it('shows loading when loading prop is true', () => {
    mount(EChart, { props: { option: OPTION, loading: true } });
    expect(chartMock.showLoading).toHaveBeenCalled();
  });
});

describe('StructureChart', () => {
  it('chart empty state when no data', () => {
    const wrapper = mount(StructureChart, { props: { data: [] } });
    expect(wrapper.findComponent(BaseEmpty).exists()).toBe(true);
    expect(wrapper.findComponent(EChart).exists()).toBe(false);
  });

  it('chart empty state when all values are zero', () => {
    const wrapper = mount(StructureChart, {
      props: {
        data: [
          { category: 'A', actual: 0, planned: 0 },
          { category: 'B', actual: 0, planned: 0 },
          { category: 'C', actual: 0, planned: 0 },
          { category: 'D', actual: 0, planned: 0 },
        ],
      },
    });
    expect(wrapper.findComponent(BaseEmpty).exists()).toBe(true);
    expect(wrapper.findComponent(EChart).exists()).toBe(false);
  });

  it('structure chart renders when data has values', async () => {
    const data = [
      { category: 'A' as const, actual: 46, planned: 45 },
      { category: 'B' as const, actual: 7, planned: 15 },
      { category: 'C' as const, actual: 8, planned: 5 },
      { category: 'D' as const, actual: 3, planned: 3 },
    ];
    const wrapper = mount(StructureChart, { props: { data } });
    await flushPromises();
    expect(wrapper.findComponent(EChart).exists()).toBe(true);
    expect(wrapper.findComponent(BaseEmpty).exists()).toBe(false);
  });

  it('passes correct option to EChart', async () => {
    const data = [
      { category: 'A' as const, actual: 46, planned: 45 },
      { category: 'B' as const, actual: 7, planned: 15 },
      { category: 'C' as const, actual: 8, planned: 5 },
      { category: 'D' as const, actual: 3, planned: 3 },
    ];
    const wrapper = mount(StructureChart, { props: { data } });
    await flushPromises();
    const chart = wrapper.findComponent(EChart);
    const option = chart.props('option') as {
      xAxis: { data: string[] };
      series: Array<{ name: string; data: number[] }>;
    };
    expect(option.xAxis.data).toEqual(['A', 'B', 'C', 'D']);
    expect(option.series[0]).toMatchObject({
      name: '实得分',
      data: [46, 7, 8, 3],
    });
    expect(option.series[1]).toMatchObject({
      name: '计划分',
      data: [45, 15, 5, 3],
    });
  });
});
