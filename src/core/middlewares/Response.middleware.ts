import { Request, Response, NextFunction } from 'express';

const responseHandler = (req: Request, res: Response, next: NextFunction): void => {
  res.success = <T = any>(
    data: T | null = null,
    message = '성공',
    statusCode = 200,
    code = 'SUCCESS'
  ): Response => {
    return res.status(statusCode).json({
      success: true,
      code,
      message,
      data,
      timestamp: new Date().toISOString(),
    });
  };

  res.fail = <T = any>(
    message = '요청 처리 중 오류가 발생했습니다.',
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
    });
  };

  next();
};

export default responseHandler;