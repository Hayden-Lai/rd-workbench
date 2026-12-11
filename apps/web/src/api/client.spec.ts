import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  del,
  get,
  patch,
  post,
  put,
  request,
  resetOnUnauthorized,
  setOnUnauthorized,
} from './client';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type FetchCall = [string, RequestInit];

describe('api client', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    resetOnUnauthorized();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetOnUnauthorized();
  });

  function firstCall(): FetchCall {
    const call = fetchMock.mock.calls[0];
    if (!call) {
      throw new Error('fetch 未被调用');
    }
    return call as FetchCall;
  }

  it('成功 JSON 返回解析后的对象', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { id: 1, name: '任务' }));

    const result = await get<{ id: number; name: string }>('/tasks/1');

    expect(result).toEqual({ id: 1, name: '任务' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = firstCall();
    expect(url).toBe('/api/tasks/1');
    expect(init.credentials).toBe('include');
  });

  it('204 返回 undefined', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    const result = await del<void>('/tasks/1');

    expect(result).toBeUndefined();
  });

  it('422 错误体抛出 ApiError 且字段正确', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(422, {
        code: 'RULE_EVIDENCE_TOO_SHORT',
        message: '证据说明不足 50 字',
        details: { min: 50, actual: 34 },
        requestId: 'req-123',
      }),
    );

    await expect(post('/evidence', { body: { text: '短' } })).rejects.toMatchObject({
      name: 'ApiError',
      code: 'RULE_EVIDENCE_TOO_SHORT',
      message: '证据说明不足 50 字',
      status: 422,
      details: { min: 50, actual: 34 },
      requestId: 'req-123',
    });
  });

  it('错误体不可解析时回退为 INTERNAL_ERROR', async () => {
    fetchMock.mockResolvedValue(
      new Response('not json', { status: 500, headers: { 'Content-Type': 'text/plain' } }),
    );

    await expect(get('/boom')).rejects.toBeInstanceOf(ApiError);
    await expect(get('/boom')).rejects.toMatchObject({ code: 'INTERNAL_ERROR', status: 500 });
  });

  it('401 触发 onUnauthorized 回调', async () => {
    const handler = vi.fn();
    setOnUnauthorized(handler);
    fetchMock.mockResolvedValueOnce(
      jsonResponse(401, { code: 'AUTH_UNAUTHENTICATED', message: '未登录' }),
    );

    await expect(get('/me')).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('非 GET 请求带 X-Requested-With 与 JSON content-type', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    await put('/tasks/1', { body: { title: '改' } });

    const [, init] = firstCall();
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Requested-With']).toBe('rdw');
    expect(headers['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ title: '改' }));
  });

  it('GET 请求不带 X-Requested-With', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));

    await get('/tasks');

    const [, init] = firstCall();
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Requested-With']).toBeUndefined();
  });

  it('query 参数用 URLSearchParams 拼接并跳过空值', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { items: [] }));

    await request('GET', '/tasks', { query: { page: 1, status: 'active', owner: undefined } });

    const [url] = firstCall();
    expect(url).toBe('/api/tasks?page=1&status=active');
  });

  it('patch 便捷函数使用 PATCH 方法', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    await patch('/tasks/1', { body: { title: '改' } });

    const [, init] = firstCall();
    expect(init.method).toBe('PATCH');
  });
});
