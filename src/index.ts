// 전역 타입 확장 (Express Request 등)
import './core/types/Global.d.ts';
export { requestContext } from './core/context/RequestContext';

// 1. Middlewares
export { validate } from './core/middlewares/Validate.middleware';
export { default as errorHandler } from './core/middlewares/ErrorHandler.middleware';
export { default as responseHandler } from './core/middlewares/Response.middleware';
export { transactionHandler } from './core/middlewares/Transaction.middleware';
export { default as requestId } from './core/middlewares/Request.middleware';

// 2. Errors & Types
export { AppError } from './core/errors/AppError';
export type { AutoRequest, BodyDto, QueryDto, ParamsDto } from './core/utils/AutoRequest';

// 3. DB
import {
  initDb,
  getPool,
  getDbExecutor,
  select,
  list,
  executeStmt,
  type DbConfig,
  type DbParams,
} from './core/db/Client';

export { initDb, getPool, getDbExecutor, select, list, executeStmt };
export type { DbConfig, DbParams };

// 4. Logger
import logger, { initLogger, type LoggerConfig } from './core/logger/Logger';
export { default as loggerFilter } from './core/logger/LoggerFilter';

export { logger, initLogger };
export type { LoggerConfig };

// 5. JWT
import { configureJwtCodec as initJwt, JwtCodecConfig} from './core/utils/JwtUtil'

// 6. Framework Entrypoint
export type FrameworkConfig = {
  db: DbConfig;
  logger: LoggerConfig;
  jwt: JwtCodecConfig;
};

export function initFramework(config: FrameworkConfig): void {
  initDb(config.db);
  initLogger(config.logger);
  initJwt(config.jwt);
}