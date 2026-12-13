import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import LoadBar from './LoadBar.vue';
import WipHint from './WipHint.vue';

describe('load bar', () => {
  it('≤100% 绿色，>110% 红色并显示预警', () => {
    const normal = mount(LoadBar, { props: { loadRate: 80 } });
    expect(normal.find('.load-bar').classes()).toContain('load-bar--success');
    expect(normal.text()).not.toContain('负荷率超过 110%');

    const danger = mount(LoadBar, { props: { loadRate: 120 } });
    expect(danger.find('.load-bar').classes()).toContain('load-bar--danger');
    expect(danger.text()).toContain('负荷率超过 110%');
  });
});

describe('wip hint', () => {
  it('wip=2 不显示，3 提示关注，4 提示需确认', () => {
    const two = mount(WipHint, { props: { wip: 2 } });
    expect(two.text()).toBe('');

    const three = mount(WipHint, { props: { wip: 3 } });
    expect(three.text()).toContain('超过 2 项，请关注');

    const four = mount(WipHint, { props: { wip: 4 } });
    expect(four.text()).toContain('超过 3 项，需确认');
  });
});
