import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import ProjectAttachments from './ProjectAttachments.vue';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

vi.mock('../../api/projects', () => ({
  listProjectAttachments: vi.fn(),
  uploadProjectAttachment: vi.fn(),
  deleteProjectAttachment: vi.fn(),
  downloadProjectAttachment: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

const mockedListProjectAttachments = vi.mocked(listProjectAttachments);
const mockedUploadProjectAttachment = vi.mocked(uploadProjectAttachment);
const mockedDeleteProjectAttachment = vi.mocked(deleteProjectAttachment);
const mockedDownloadProjectAttachment = vi.mocked(downloadProjectAttachment);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedElMessageSuccess = vi.mocked(ElMessage.success);
const mockedElMessageError = vi.mocked(ElMessage.error);

function makeAttachment(
  overrides: Partial<ProjectAttachment> = {},
): ProjectAttachment {
  return {
    id: 1,
    original_name: '设计文档.pdf',
    mime: 'application/pdf',
    size: 2048576,
    uploaded_by: 12,
    uploaded_by_name: '郑雅琴',
    created_at: '2026-12-15T08:30:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountComponent(): ReturnType<typeof mount> {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function selectFile(
  wrapper: ReturnType<typeof mount>,
  name = '报告.pdf',
): Promise<void> {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['file'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  await input.trigger('change');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjectAttachments.mockReset();
  mockedUploadProjectAttachment.mockReset();
  mockedDeleteProjectAttachment.mockReset();
  mockedDownloadProjectAttachment.mockReset();
  mockedConfirmDanger.mockReset();
  mockedElMessageSuccess.mockReset();
  mockedElMessageError.mockReset();

  mockedListProjectAttachments.mockResolvedValue({
    items: [],
    can_upload: false,
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectAttachments', () => {
  it('渲染附件列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [
        makeAttachment({ size: 2048576 }),
        makeAttachment({
          id: 2,
          original_name: '测试报告.xlsx',
          size: 15360,
          uploaded_by: 13,
          uploaded_by_name: '张三',
          created_at: '2026-12-15T09:00:00.000Z',
        }),
      ],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    const rows = wrapper.findAll('.project-attachment-table tbody tr');
    expect(rows).toHaveLength(2);
    expect(wrapper.text()).toContain('设计文档.pdf');
    expect(wrapper.text()).toContain('测试报告.xlsx');
    expect(wrapper.text()).toContain('2.0 MB');
    expect(wrapper.text()).toContain('15 KB');
    expect(wrapper.text()).toContain('郑雅琴');
    expect(wrapper.text()).toContain('张三');
  });

  it('空列表显示暂无附件', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('.project-attachments-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无附件');
  });

  it('can_upload=true 显示上传按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示上传按钮', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      false,
    );
  });

  it('can_upload=true 显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      false,
    );
  });

  it('点击下载调用 downloadProjectAttachment', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-download"]').trigger('click');
    expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith('1', 1);
  });

  it('点击删除确认后调用 deleteProjectAttachment 并刷新', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(true);
    mockedDeleteProjectAttachment.mockResolvedValue({
      id: 1,
      deleted: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalledWith(
      '确认删除附件「设计文档.pdf」？删除后不可恢复。',
      { title: '删除附件', confirmText: '删除' },
    );
    expect(mockedDeleteProjectAttachment).toHaveBeenCalledWith('1', 1);
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已删除');
  });

  it('点击删除取消后不调用', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();

    expect(mockedDeleteProjectAttachment).not.toHaveBeenCalled();
  });

  it('上传成功后刷新列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockResolvedValue(makeAttachment());

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedUploadProjectAttachment).toHaveBeenCalledWith(
      '1',
      expect.any(File),
    );
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已上传');
  });

  it('上传失败显示错误消息', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockRejectedValue(
      new ApiError({
        code: 'FILE_TYPE_NOT_ALLOWED',
        message: '文件类型不允许',
        status: 415,
      }),
    );

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedElMessageError).toHaveBeenCalledWith('文件类型不允许');
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(1);
  });
});

