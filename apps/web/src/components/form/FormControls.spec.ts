import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import FormInput from './FormInput.vue';
import FormSelect from './FormSelect.vue';
import FormTextarea from './FormTextarea.vue';
import Tabs from './Tabs.vue';

describe('form controls', () => {
  describe('FormInput', () => {
    it('输入更新触发 update:modelValue', async () => {
      const wrapper = mount(FormInput, {
        props: { modelValue: '' },
      });
      const input = wrapper.find('input');
      await input.setValue('测试内容');
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['测试内容']);
    });

    it('error 时显示错误文案并设置 aria 属性', () => {
      const wrapper = mount(FormInput, {
        props: { modelValue: '', error: '请输入内容' },
      });
      const input = wrapper.find('input');
      expect(wrapper.find('.form-error').text()).toBe('请输入内容');
      expect(input.attributes('aria-invalid')).toBe('true');
      expect(input.attributes('aria-describedby')).toBeTruthy();
    });

    it('disabled 时禁用输入框', () => {
      const wrapper = mount(FormInput, {
        props: { modelValue: '', disabled: true },
      });
      expect(wrapper.find('input').attributes('disabled')).toBeDefined();
    });

    it('blur 事件触发', async () => {
      const wrapper = mount(FormInput, {
        props: { modelValue: '' },
      });
      await wrapper.find('input').trigger('blur');
      expect(wrapper.emitted('blur')).toHaveLength(1);
    });
  });

  describe('FormSelect', () => {
    it('选择更新触发 update:modelValue', async () => {
      const wrapper = mount(FormSelect, {
        props: {
          modelValue: 'a',
          options: [
            { value: 'a', label: '选项 A' },
            { value: 'b', label: '选项 B' },
          ],
        },
      });
      const select = wrapper.find('select');
      await select.setValue('b');
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['b']);
    });

    it('error 时显示错误文案', () => {
      const wrapper = mount(FormSelect, {
        props: {
          modelValue: 'a',
          options: [{ value: 'a', label: '选项 A' }],
          error: '请选择选项',
        },
      });
      expect(wrapper.find('.form-error').text()).toBe('请选择选项');
      expect(wrapper.find('select').attributes('aria-invalid')).toBe('true');
    });

    it('disabled 时禁用选择框', () => {
      const wrapper = mount(FormSelect, {
        props: {
          modelValue: 'a',
          options: [{ value: 'a', label: '选项 A' }],
          disabled: true,
        },
      });
      expect(wrapper.find('select').attributes('disabled')).toBeDefined();
    });
  });

  describe('FormTextarea', () => {
    it('输入更新触发 update:modelValue', async () => {
      const wrapper = mount(FormTextarea, {
        props: { modelValue: '' },
      });
      const textarea = wrapper.find('textarea');
      await textarea.setValue('多行文本');
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['多行文本']);
    });

    it('error 时显示错误文案', () => {
      const wrapper = mount(FormTextarea, {
        props: { modelValue: '', error: '内容不能为空' },
      });
      expect(wrapper.find('.form-error').text()).toBe('内容不能为空');
      expect(wrapper.find('textarea').attributes('aria-invalid')).toBe('true');
    });

    it('disabled 时禁用文本域', () => {
      const wrapper = mount(FormTextarea, {
        props: { modelValue: '', disabled: true },
      });
      expect(wrapper.find('textarea').attributes('disabled')).toBeDefined();
    });
  });

  describe('Tabs', () => {
    const tabs = [
      { key: 'tab1', label: '标签一' },
      { key: 'tab2', label: '标签二' },
      { key: 'tab3', label: '标签三', disabled: true },
    ];

    it('点击切换触发 update:modelValue', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab1' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[1]!.trigger('click');
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2']);
    });

    it('disabled tab 不可切换', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab1' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[2]!.trigger('click');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('键盘 Enter 切换', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab1' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[1]!.trigger('keydown', { key: 'Enter' });
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2']);
    });

    it('键盘 Space 切换', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab1' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[1]!.trigger('keydown', { key: ' ' });
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2']);
    });

    it('键盘 ArrowRight 切换到下一个可用 tab', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab1' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[0]!.trigger('keydown', { key: 'ArrowRight' });
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab2']);
    });

    it('键盘 ArrowLeft 切换到上一个可用 tab', async () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab2' },
      });
      const tabButtons = wrapper.findAll('button');
      await tabButtons[1]!.trigger('keydown', { key: 'ArrowLeft' });
      expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tab1']);
    });

    it('当前 tab 高亮', () => {
      const wrapper = mount(Tabs, {
        props: { tabs, modelValue: 'tab2' },
      });
      const tabButtons = wrapper.findAll('button');
      expect(tabButtons[1]!.classes()).toContain('tab--active');
      expect(tabButtons[1]!.attributes('aria-selected')).toBe('true');
    });
  });
});
