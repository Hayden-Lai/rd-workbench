import { beforeEach, describe, expect, it, vi } from 'vitest';

const { confirmMock } = vi.hoisted(() => {
  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
  return { confirmMock };
});

vi.mock('element-plus', () => ({
  ElMessageBox: {
    confirm: confirmMock,
  },
}));

import { confirmAction, confirmDanger } from './confirm';

describe('confirmDanger', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定删除吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        confirmButtonClass: 'el-button--danger',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('关闭时返回 false', async () => {
    confirmMock.mockRejectedValue('close');
    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
  });

  it('其他异常继续抛出', async () => {
    confirmMock.mockRejectedValue(new Error('boom'));
    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
  });

  it('自定义文案透传', async () => {
    confirmMock.mockResolvedValue(undefined);
    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
    expect(confirmMock).toHaveBeenCalledWith(
      'msg',
      'T',
      expect.objectContaining({
        confirmButtonText: '删',
        cancelButtonText: '留',
        confirmButtonClass: 'el-button--danger',
      }),
    );
  });
});

describe('confirmAction', () => {
  beforeEach(() => {
    confirmMock.mockReset();
  });

  it('确认时返回 true 且不带 danger class', async () => {
    confirmMock.mockResolvedValue(undefined);
    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
    expect(confirmMock).toHaveBeenCalledWith(
      '确定提交吗？',
      '请确认',
      expect.objectContaining({
        type: 'warning',
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        autofocus: false,
        closeOnClickModal: false,
      }),
    );
    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
  });

  it('取消时返回 false', async () => {
    confirmMock.mockRejectedValue('cancel');
    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
  });
});
