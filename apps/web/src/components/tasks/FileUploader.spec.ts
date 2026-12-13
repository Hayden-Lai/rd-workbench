import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';

vi.mock('../../api/client', () => ({
  postForm: vi.fn(),
  ApiError: class ApiError extends Error {},
}));

import FileUploader from './FileUploader.vue';
import { postForm } from '../../api/client';

const mockedPostForm = vi.mocked(postForm);

function selectFiles(
  wrapper: ReturnType<typeof mount>,
  files: File[],
): Promise<void> {
  const input = wrapper.find('[data-testid="file-input"]');
  Object.defineProperty(input.element, 'files', {
    value: files,
    configurable: true,
  });
  return input.trigger('change');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedPostForm.mockResolvedValue({
    id: 1,
    original_name: 'a.png',
    size: 5,
    mime: 'image/png',
  });
});

describe('uploader', () => {
  it('不支持的扩展名显示错误', async () => {
    const wrapper = mount(FileUploader, { props: { taskId: '9' } });
    await selectFiles(wrapper, [new File(['abc'], 'virus.exe')]);
    expect(wrapper.text()).toContain('文件类型不支持');
  });

  it('超过大小限制显示错误', async () => {
    const wrapper = mount(FileUploader, {
      props: { taskId: '9', maxSize: 4 },
    });
    await selectFiles(wrapper, [new File(['123456'], 'big.png')]);
    expect(wrapper.text()).toContain('文件大小超过限制');
  });

  it('上传成功触发 uploaded 事件', async () => {
    const wrapper = mount(FileUploader, { props: { taskId: '9' } });
    await selectFiles(wrapper, [new File(['abc'], 'a.png')]);
    const upload = wrapper
      .findAll('button')
      .find((item) => item.text() === '上传');
    await upload?.trigger('click');
    await flushPromises();

    expect(mockedPostForm).toHaveBeenCalledTimes(1);
    expect(wrapper.emitted('uploaded')?.[0]?.[0]).toMatchObject({
      id: 1,
      originalName: 'a.png',
      size: 5,
      mime: 'image/png',
    });
  });
});
