import { describe, expect, it, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import BaseButton from './BaseButton.vue';
import BaseTag from './BaseTag.vue';
import BaseCard from './BaseCard.vue';
import BaseStatCard from './BaseStatCard.vue';
import BaseEmpty from './BaseEmpty.vue';
import BaseLoading from './BaseLoading.vue';
import BaseError from './BaseError.vue';
import BaseModal from './BaseModal.vue';
import BaseToast from './BaseToast.vue';
import BaseSkeleton from './BaseSkeleton.vue';
import PageHeader from './PageHeader.vue';

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  props: {
    to: {
      type: String,
      default: 'body',
    },
  },
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const globalWithTeleportStub = {
  stubs: {
    Teleport: TeleportStub,
  },
};

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('base components A', () => {
  describe('BaseButton', () => {
    it('渲染默认插槽内容', () => {
      const wrapper = mount(BaseButton, {
        slots: { default: '保存' },
      });
      expect(wrapper.text()).toContain('保存');
      expect(wrapper.classes()).toContain('btn');
      expect(wrapper.classes()).toContain('btn-primary');
    });

    it('点击触发 click 事件', async () => {
      const wrapper = mount(BaseButton);
      await wrapper.trigger('click');
      expect(wrapper.emitted('click')).toHaveLength(1);
    });

    it('disabled 时不触发', async () => {
      const wrapper = mount(BaseButton, {
        props: { disabled: true },
      });
      await wrapper.trigger('click');
      expect(wrapper.emitted('click')).toBeUndefined();
    });

    it('loading 时禁用且显示加载指示器', () => {
      const wrapper = mount(BaseButton, {
        props: { loading: true },
        slots: { default: '提交' },
      });
      expect(wrapper.classes()).toContain('btn-loading');
      expect(wrapper.find('.btn-spinner').exists()).toBe(true);
      expect(wrapper.attributes('disabled')).toBeDefined();
    });
  });

  describe('BaseTag', () => {
    it('渲染默认插槽', () => {
      const wrapper = mount(BaseTag, {
        slots: { default: '进行中' },
      });
      expect(wrapper.text()).toContain('进行中');
      expect(wrapper.classes()).toContain('tag');
    });

    it('closable 时点击关闭图标触发 close 事件', async () => {
      const wrapper = mount(BaseTag, {
        props: { closable: true },
        slots: { default: '可关闭' },
      });
      const closeButton = wrapper.find('.tag-close');
      expect(closeButton.exists()).toBe(true);
      await closeButton.trigger('click');
      expect(wrapper.emitted('close')).toHaveLength(1);
    });
  });

  describe('BaseCard', () => {
    it('渲染标题与默认插槽', () => {
      const wrapper = mount(BaseCard, {
        props: { title: '卡片标题' },
        slots: { default: '<p>卡片内容</p>' },
      });
      expect(wrapper.text()).toContain('卡片标题');
      expect(wrapper.text()).toContain('卡片内容');
    });

    it('loading 时显示加载占位', () => {
      const wrapper = mount(BaseCard, {
        props: { loading: true },
      });
      expect(wrapper.find('.card-loading-placeholder').exists()).toBe(true);
      expect(wrapper.classes()).toContain('card-loading');
    });

    it('error 时显示错误文案', () => {
      const wrapper = mount(BaseCard, {
        props: { error: '加载失败' },
      });
      expect(wrapper.find('.card-error-text').text()).toBe('加载失败');
      expect(wrapper.classes()).toContain('card-error');
    });

    it('empty 时显示空态', () => {
      const wrapper = mount(BaseCard, {
        props: { empty: true },
      });
      expect(wrapper.find('.card-empty-text').text()).toBe('暂无数据');
      expect(wrapper.classes()).toContain('card-empty');
    });
  });

  describe('BaseStatCard', () => {
    it('渲染 label/value/unit', () => {
      const wrapper = mount(BaseStatCard, {
        props: { label: '总积分', value: 128, unit: '分' },
      });
      expect(wrapper.text()).toContain('总积分');
      expect(wrapper.text()).toContain('128');
      expect(wrapper.text()).toContain('分');
    });

    it('trend 为 up 时显示上升样式', () => {
      const wrapper = mount(BaseStatCard, {
        props: { label: '积分', value: 10, trend: 'up', trendValue: '+2' },
      });
      expect(wrapper.find('.stat-card-trend-up').exists()).toBe(true);
    });

    it('loading 时显示骨架', () => {
      const wrapper = mount(BaseStatCard, {
        props: { label: '积分', value: 0, loading: true },
      });
      expect(wrapper.find('.stat-card-skeleton').exists()).toBe(true);
    });

    it('error 时显示错误', () => {
      const wrapper = mount(BaseStatCard, {
        props: { label: '积分', value: 0, error: '获取失败' },
      });
      expect(wrapper.find('.stat-card-error').text()).toBe('获取失败');
    });
  });

  describe('BaseEmpty', () => {
    it('渲染默认描述', () => {
      const wrapper = mount(BaseEmpty);
      expect(wrapper.find('.empty-description').text()).toBe('暂无数据');
    });

    it('自定义 description 生效', () => {
      const wrapper = mount(BaseEmpty, {
        props: { description: '还没有任务' },
      });
      expect(wrapper.find('.empty-description').text()).toBe('还没有任务');
    });

    it('渲染 actions 插槽', () => {
      const wrapper = mount(BaseEmpty, {
        slots: { actions: '<button>新建任务</button>' },
      });
      expect(wrapper.find('.empty-actions').exists()).toBe(true);
      expect(wrapper.find('.empty-actions').text()).toContain('新建任务');
    });
  });

  describe('BaseLoading', () => {
    it('渲染默认文本', () => {
      const wrapper = mount(BaseLoading);
      expect(wrapper.find('.loading-text').text()).toBe('加载中...');
    });

    it('自定义 text 生效', () => {
      const wrapper = mount(BaseLoading, {
        props: { text: '拼命加载中' },
      });
      expect(wrapper.find('.loading-text').text()).toBe('拼命加载中');
    });

    it('fullscreen 时添加全屏类', () => {
      const wrapper = mount(BaseLoading, {
        props: { fullscreen: true },
      });
      expect(wrapper.classes()).toContain('loading-fullscreen');
    });
  });

  describe('BaseError', () => {
    it('渲染默认标题', () => {
      const wrapper = mount(BaseError);
      expect(wrapper.find('.error-title').text()).toBe('出错了');
    });

    it('自定义 title/description 生效', () => {
      const wrapper = mount(BaseError, {
        props: { title: '网络异常', description: '请检查网络连接' },
      });
      expect(wrapper.find('.error-title').text()).toBe('网络异常');
      expect(wrapper.find('.error-description').text()).toBe('请检查网络连接');
    });

    it('retryable 时点击重试触发 retry 事件', async () => {
      const wrapper = mount(BaseError, {
        props: { retryable: true },
      });
      const retryButton = wrapper.find('.error-retry-btn');
      expect(retryButton.exists()).toBe(true);
      await retryButton.trigger('click');
      expect(wrapper.emitted('retry')).toHaveLength(1);
    });
  });

  describe('BaseModal', () => {
    it('visible 为 false 时不渲染', () => {
      const wrapper = mount(BaseModal, {
        props: { visible: false },
        global: globalWithTeleportStub,
      });
      expect(wrapper.find('.modal-mask').exists()).toBe(false);
    });

    it('visible 为 true 时渲染标题与内容', () => {
      const wrapper = mount(BaseModal, {
        props: { visible: true, title: '确认操作' },
        slots: { default: '<p>确定要删除吗？</p>' },
        global: globalWithTeleportStub,
      });
      expect(wrapper.find('.modal-mask').exists()).toBe(true);
      expect(wrapper.find('.modal-title').text()).toBe('确认操作');
      expect(wrapper.find('.modal-body').text()).toContain('确定要删除吗？');
    });

    it('点击遮罩触发 close', async () => {
      const wrapper = mount(BaseModal, {
        props: { visible: true },
        global: globalWithTeleportStub,
      });
      await wrapper.find('.modal-mask').trigger('click');
      expect(wrapper.emitted('close')).toHaveLength(1);
      expect(wrapper.emitted('update:visible')?.[0]).toEqual([false]);
    });

    it('点击关闭按钮触发 close', async () => {
      const wrapper = mount(BaseModal, {
        props: { visible: true },
        global: globalWithTeleportStub,
      });
      await wrapper.find('.modal-close').trigger('click');
      expect(wrapper.emitted('close')).toHaveLength(1);
      expect(wrapper.emitted('update:visible')?.[0]).toEqual([false]);
    });

    it('点击确认按钮触发 confirm', async () => {
      const wrapper = mount(BaseModal, {
        props: { visible: true },
        global: globalWithTeleportStub,
      });
      await wrapper.find('.modal-btn--primary').trigger('click');
      expect(wrapper.emitted('confirm')).toHaveLength(1);
    });

    it('ESC 键触发 close', async () => {
      const wrapper = mount(BaseModal, {
        props: { visible: true },
        global: globalWithTeleportStub,
      });
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await wrapper.vm.$nextTick();
      expect(wrapper.emitted('close')).toHaveLength(1);
      expect(wrapper.emitted('update:visible')?.[0]).toEqual([false]);
    });
  });

  describe('BaseToast', () => {
    it('visible 为 true 时显示消息', () => {
      const wrapper = mount(BaseToast, {
        props: { visible: true, message: '保存成功' },
        global: globalWithTeleportStub,
      });
      expect(wrapper.find('.toast').exists()).toBe(true);
      expect(wrapper.find('.toast-message').text()).toBe('保存成功');
    });

    it('不同 type 显示对应类名', () => {
      const wrapper = mount(BaseToast, {
        props: { visible: true, message: '警告', type: 'warning' },
        global: globalWithTeleportStub,
      });
      expect(wrapper.find('.toast').classes()).toContain('toast-warning');
    });

    it('duration 后自动触发 close', async () => {
      vi.useFakeTimers();
      const wrapper = mount(BaseToast, {
        props: { visible: true, message: '提示', duration: 3000 },
        global: globalWithTeleportStub,
      });
      vi.advanceTimersByTime(3000);
      await wrapper.vm.$nextTick();
      expect(wrapper.emitted('close')).toHaveLength(1);
      expect(wrapper.emitted('update:visible')?.[0]).toEqual([false]);
    });
  });

  describe('BaseSkeleton', () => {
    it('渲染指定行数', () => {
      const wrapper = mount(BaseSkeleton, {
        props: { lines: 3 },
      });
      expect(wrapper.findAll('.base-skeleton__line')).toHaveLength(3);
    });
  });

  describe('PageHeader', () => {
    it('渲染标题', () => {
      const wrapper = mount(PageHeader, {
        props: { title: '页面标题' },
      });
      expect(wrapper.find('.page-header__title').text()).toBe('页面标题');
    });

    it('渲染说明与右侧操作插槽', () => {
      const wrapper = mount(PageHeader, {
        props: { title: '页面标题', description: '说明文字' },
        slots: { actions: '<button>新建任务</button>' },
      });
      expect(wrapper.find('.page-header__description').text()).toBe('说明文字');
      expect(wrapper.find('.page-header__actions').text()).toContain('新建任务');
    });
  });
});
