import {
  ERROR_MESSAGES_ZH,
  type ErrorCode,
} from '@rdw/shared';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  /** 可选：覆盖该错误码的默认 HTTP 状态（个别契约把校验失败定义为 422）。 */
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}
