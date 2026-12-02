import 'express';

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
}