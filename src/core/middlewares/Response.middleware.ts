import { Request, Response, NextFunction } from 'express';
import { requestContext } from '@context/requestContext';

const responseHandler = (req: Request, res: Response, next: NextFunction): void => {
  res.success = <T = any>(
    data: T | null = null,
    message = '정상적으로 처리되었습니다.',
    statusCode = 200
  ): Response => {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
      traceId: requestContext.getTraceId()
    });
  };

  res.fail = <T = any>(
    message = '예상치 못한 오류가 발생했습니다.',
    statusCode = 400,
    code = 'BAD_REQUEST',
    data: T | null = null
  ): Response => {
    return res.status(statusCode).json({
      success: false,
      code,
      message,
      data,
      timestamp: new Date().toISOString(),
      traceId: requestContext.getTraceId()
    });
  };

  next();
};

export default responseHandler;