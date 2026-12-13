import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ZodError } from 'zod';
import {
  ERROR_HTTP_STATUS,
  ERROR_MESSAGES_ZH,
  type ErrorCode,
} from '@rdw/shared';
import { AppError } from '../errors/app-error';

type RequestWithId = { id?: string };
type ResponseLike = {
  code(statusCode: number): ResponseLike;
  send(body: unknown): void;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<ResponseLike>();
    const request = ctx.getRequest<RequestWithId>();
    const requestId = typeof request.id === 'string' ? request.id : '';

    let httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: ErrorCode = 'INTERNAL_ERROR';
    let message = ERROR_MESSAGES_ZH.INTERNAL_ERROR;
    let details: unknown;

    if (exception instanceof AppError) {
      httpStatus = exception.httpStatus ?? ERROR_HTTP_STATUS[exception.code];
      code = exception.code;
      message = exception.message;
      details = exception.details;
    } else if (exception instanceof ZodError) {
      httpStatus = HttpStatus.BAD_REQUEST;
      code = 'VALIDATION_FAILED';
      message = ERROR_MESSAGES_ZH.VALIDATION_FAILED;
      details = exception.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
    } else if (exception instanceof HttpException) {
      const nestStatus = exception.getStatus();
      if (nestStatus === HttpStatus.NOT_FOUND) {
        httpStatus = HttpStatus.NOT_FOUND;
        code = 'NOT_FOUND';
        message = ERROR_MESSAGES_ZH.NOT_FOUND;
      } else if (nestStatus === HttpStatus.UNAUTHORIZED) {
        httpStatus = HttpStatus.UNAUTHORIZED;
        code = 'AUTH_UNAUTHENTICATED';
        message = ERROR_MESSAGES_ZH.AUTH_UNAUTHENTICATED;
      } else if (nestStatus === HttpStatus.FORBIDDEN) {
        httpStatus = HttpStatus.FORBIDDEN;
        code = 'PERM_FORBIDDEN';
        message = ERROR_MESSAGES_ZH.PERM_FORBIDDEN;
      } else if (
        nestStatus >= HttpStatus.BAD_REQUEST &&
        nestStatus < HttpStatus.INTERNAL_SERVER_ERROR
      ) {
        httpStatus = HttpStatus.BAD_REQUEST;
        code = 'VALIDATION_FAILED';
        message = ERROR_MESSAGES_ZH.VALIDATION_FAILED;
      } else {
        httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
        code = 'INTERNAL_ERROR';
        message = ERROR_MESSAGES_ZH.INTERNAL_ERROR;
        this.logger.error(exception.message, exception.stack);
      }
    } else {
      httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;
      code = 'INTERNAL_ERROR';
      message = ERROR_MESSAGES_ZH.INTERNAL_ERROR;
      if (exception instanceof Error) {
        this.logger.error(exception.message, exception.stack);
      } else {
        this.logger.error(String(exception));
      }
    }

    const body: Record<string, unknown> = {
      code,
      message,
      requestId,
    };
    if (details !== undefined) {
      body.details = details;
    }

    response.code(httpStatus).send(body);
  }
}
