import 'express';
import { AppError as AppErrorClass } from '@errors/AppError';
import loggerInstance from '@logger/Logger';

declare global {
  namespace Express {
    interface Response {
      success: <T = any>(
        data?: T | null,
        message?: string,
        statusCode?: number,
        code?: string
      ) => Response;

      fail: <T = any>(
        message?: string,
        statusCode?: number,
        code?: string,
        data?: T | null
      ) => Response;
    }
  }

  var AppError: typeof AppErrorClass; // Custom Error
  var logger: typeof loggerInstance; // logger
}