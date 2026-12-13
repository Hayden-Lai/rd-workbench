import { ERROR_HTTP_STATUS, ERROR_MESSAGES_ZH } from '@rdw/shared';
import type { FastifyReply, FastifyRequest } from 'fastify';

/** 初始化完成前必须放行的路径（完整 URL，含 /api 前缀）。 */
const INIT_EXEMPT_PATHS = new Set([
  '/api/health',
  '/api/init',
  '/api/init/status',
  '/api/init/seed',
  '/api/init/create-boss',
  '/api/init/seed-demo',
]);

function normalizePath(url: string): string {
  const path = url.split('?')[0] ?? '';
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

export function isInitExemptPath(url: string): boolean {
  return INIT_EXEMPT_PATHS.has(normalizePath(url));
}

/** 未初始化时统一返回 RULE_INIT_REQUIRED（422），与全局错误格式一致。 */
export function replyInitRequired(
  request: FastifyRequest,
  reply: FastifyReply,
): void {
  const code = 'RULE_INIT_REQUIRED' as const;
  reply.code(ERROR_HTTP_STATUS[code]).send({
    code,
    message: ERROR_MESSAGES_ZH[code],
    requestId: request.id ?? '',
  });
}
