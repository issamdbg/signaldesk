import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus
} from '@nestjs/common';
import { Response, Request } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred';
    let details: any = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res: any = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        message = res.message || message;
        code = res.error || code;
        details = res.details || [];
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      if (message.includes('transition') || message.includes('concurrency') || message.includes('conflict')) {
        status = HttpStatus.CONFLICT;
        code = 'RESOURCE_CONFLICT';
      }
    }

    const requestId =
      (request.headers['x-request-id'] as string) ||
      `req-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    response.status(status).json({
      error: {
        code,
        message,
        requestId,
        details: Array.isArray(details) ? details : [details]
      }
    });
  }
}

