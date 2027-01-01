// 전역 타입 확장 (Express Request 등)
import './core/types/Global.d.ts';

// 2. Errors & Types
export { AppError } from './core/errors/AppError';

// 3. DB
import {
  initDb,
  DbConfig
} from './core/db/Client';

// 4. Logger
import logger, { initLogger, type LoggerConfig } from './core/logger/Logger';

export { logger };

// 5. JWT
import {
  configureJwtCodec as initJwt,
  type JwtCodecConfig,
} from './core/utils/JwtUtil';

// 6. Framework Entrypoint
import { configureAuthMiddleware as initAuth, type AuthFrameworkDefaults } from './core/middlewares/Auth.middleware';

export type FrameworkConfig = {
  db: DbConfig;
  logger: LoggerConfig;
  jwt: JwtCodecConfig;
  auth?: AuthFrameworkDefaults;
};

export function initFramework(config: FrameworkConfig): void {
  initLogger(config.logger);
  initDb(config.db);
  initJwt(config.jwt);

  if (config.auth) {
    initAuth(config.auth);
  }
}