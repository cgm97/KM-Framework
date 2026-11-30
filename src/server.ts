import express, { Request, Response, NextFunction } from 'express';
// import cors from 'cors';

import config from '@config';
import { AppError } from '@errors/AppError';
import loggerInstance from '@logger/Logger';
import loggerFilter from '@logger/LoggerFilter';
import responseHandler from '@middlewares/Response.middleware';
import errorHandler from '@middlewares/ErrorHandler.middleware';
import indexRoutes from '@routes/index.routes';

// 전역 객체(Global) 초기화
global.AppError = AppError;
global.logger = loggerInstance;

const app = express();
const port = config.port;

// 1. 기본 파서 및 보안 미들웨어
app.use(express.json());
// app.use(cors());

// 2. 공통 로깅 및 표준 응답 래퍼 미들웨어
app.use(loggerFilter);
app.use(responseHandler);

// 3. 헬스 체크용 기본 라우트
app.get('/', (req: Request, res: Response) => {
  logger.info('Health check endpoint accessed');
  res.success({ msg: 'Hello World!', env: config.env }, '서버 진입 성공');
});

// 4. 비즈니스 도메인 라우터 연결
app.use(indexRoutes);

// 5. 미등록 경로(404) 예외 처리
app.use((req: Request, res: Response, next: NextFunction) => {
  next(
    new AppError(
      `요청하신 경로(${req.originalUrl})를 찾을 수 없습니다.`,
      404,
      'NOT_FOUND',
      true
    )
  );
});

// 6. 전역 예외 처리 미들웨어 (반드시 최하단 위치)
app.use(errorHandler);

// 7. 서버 기동
app.listen(port, () => {
  logger.info(`Server listening at http://localhost:${port} [${config.env}]`);
});
