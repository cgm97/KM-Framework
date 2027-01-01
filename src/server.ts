import express, { Request, Response, NextFunction } from 'express';
// import cors from 'cors';

import config from '@config';
import { AppError } from '@errors/AppError';
import logger from '@logger/Logger';
import loggerFilter from '@logger/LoggerFilter';
import requestHandler from '@middlewares/Request.middleware';
import responseHandler from '@middlewares/Response.middleware';
import errorHandler from '@middlewares/ErrorHandler.middleware';
import { transactionHandler } from '@middlewares/Transaction.middleware';
import indexRoutes from '@routes/index.routes';
import { initDb } from '@db/Client'
import { configureJwtCodec } from '@utils/JwtUtil'
import { configureAuthMiddleware as initAuth, type AuthFrameworkDefaults } from './core/middlewares/Auth.middleware';

const app = express();
const port = config.port;

initDb({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.pass,
  database: config.db.schema,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true
});

configureJwtCodec({
  secret: config.jwt_secret,
  algorithm: "HS256",
  issuer: "KM",
  audience: "KM-api",
  accessExpiresIn: "15m",   // 예: '15m', 900
  refreshExpiresIn: '14d',  // 예: '14d', 1209600
  clockToleranceSec: 10,
  unauthorizedCode: 'UNAUTHORIZED'
})

initAuth({
  scheme: "Bearer",
  forbiddenCode: "FORBIDDEN",
  unauthorizedCode: "UNAUTHORIZED"
})

// 1. 기본 파서 및 보안 미들웨어
app.use(requestHandler);
app.use(express.json());
// app.use(cors());

// 2. 공통 로깅 및 표준 응답 래퍼 미들웨어
app.use(loggerFilter);
app.use(responseHandler);

// Transaction 미들웨어 1Req = 1Trans
app.use(transactionHandler());

// 3. 헬스 체크용 기본 라우트
app.get('/', (req: Request, res: Response) => {
  logger.debug('Health check endpoint accessed');
  res.success({ msg: 'Hello World!', env: config.env });
});

// 4. 비즈니스 도메인 라우터 연결
app.use(indexRoutes);

// 5. 미등록 경로(404) 예외 처리
app.use((req: Request, res: Response, next: NextFunction) => {
  next(
    new AppError(
      `요청하신 경로(${req.originalUrl})를 찾을 수 없습니다.`,
      404,
      'NOT_FOUND'
    )
  );
});

// 6. 전역 예외 처리 미들웨어 (반드시 최하단 위치)
app.use(errorHandler);

// 7. 서버 기동
app.listen(port, () => {
  logger.info(`Server listening at http://localhost:${port} [${config.env}]`);
});
