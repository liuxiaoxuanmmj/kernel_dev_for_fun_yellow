import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : exception.message || '服务器内部错误';

    const isDevelopment = process.env.NODE_ENV === 'development';

    const errorResponse = {
      statusCode: status,
      message: message,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    // 在开发环境中添加详细的错误信息
    if (isDevelopment) {
      errorResponse['error'] = exception.name;
      errorResponse['stack'] = exception.stack;
      errorResponse['details'] = exception.response || exception.message;
      // 特别处理验证错误，显示详细的验证失败信息
      if (status === HttpStatus.BAD_REQUEST && exception.response && exception.response.message) {
        errorResponse['validationErrors'] = exception.response.message;
      }
    }

    // 打印错误信息到控制台日志
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `[${status} Error] ${request.method} ${request.url}`,
        exception.stack,
        'HttpExceptionFilter',
      );
    } else {
      // 为所有其他错误打印详细信息
      this.logger.warn(
        `[${status} Error] ${request.method} ${request.url} - ${message}`,
        JSON.stringify(exception.response || exception.message),
        'HttpExceptionFilter'
      );
    }

    response.status(status).json(errorResponse);
  }
}
