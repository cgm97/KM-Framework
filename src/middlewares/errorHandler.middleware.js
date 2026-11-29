const logger = require('@middlewares/logger');

const errorHandler = (err, req, res, next) => {
  res.locals.error = err;

  const statusCode = err.statusCode || 500;
  const errorCode = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.isOperational ? err.message : '서버 내부 오류가 발생했습니다.';

  // 1. 에러 로그 기록 (스택 트레이스 포함)
  logger.error(`[EXCEPTION] ${err.message}`, {
    method: req.method,
    url: req.originalUrl,
    data: err.stack
  });

  // 2. 표준 실패 레이아웃으로 클라이언트 응답
  res.fail(message, statusCode, errorCode);
};

module.exports = errorHandler;