import { Request, Response, NextFunction } from 'express';
import logger from '../logger/Logger';
import { AppError } from '../errors/AppError';

// 일반 Error에 커스텀 속성이 선택적으로 붙을 수 있도록 타입 정의
interface CustomError extends Error {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
}

const errorHandler = (
  err: CustomError | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  res.locals.error = err;

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.isOperational ? err.message : '서버 내부 오류가 발생했습니다.';

  // 1. 에러 로그 기록 (스택 트레이스 포함)
  // logger.error(`[EXCEPTION] ${err.message}`, {
  //   method: req.method,
  //   url: req.originalUrl,
  //   data: err.stack,
  // });

  const cleanStack = err.stack
      ?.split('\n')
      .filter((line) => !line.includes('node_modules'))
      .join('\n');

    logger.error(`[EXCEPTION] ${err.message}\n${cleanStack}`, {
      method: req.method,
      url: req.originalUrl,
    });

  // 2. 표준 실패 레이아웃으로 클라이언트 응답 (responseHandler에서 확장한 res.fail 사용)
  res.fail(message, statusCode, errorCode);
};

export default errorHandler;