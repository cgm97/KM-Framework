const logger = require('@middlewares/logger');  // logger.js 임포트

const loggerFilter = (req, res, next) => {
  const startTime = Date.now();

  // 1. 들어오는 요청(Request) 데이터 로깅
  logger.info('▶ [REQUEST]', {
    method: req.method,
    url: req.originalUrl,
    data: {
      query: req.query,
      params: req.params,
      body: req.body,
    },
  });

  // 2. 나가는 응답(Response) 데이터 로깅
  const originalJson = res.json;
  let responseData = null;

  res.json = function (body) {
    responseData = body;
    return originalJson.call(this, body);
  };

  // 3. 응답 완료 시점(finish)에 상태코드, 소요시간, 응답 데이터 로깅
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const status = res.statusCode;
    const logLevel = status >= 400 ? 'error' : 'info';

    logger.info(logLevel, `◀ [RESPONSE] Status: ${status} (${duration}ms)`, {
      method: req.method,
      url: req.originalUrl,
      data: responseData,
    });
  });

  next(); // 다음 필터/라우터로 전달
};

module.exports = loggerFilter;