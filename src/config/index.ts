import path from 'path';
import dotenv from 'dotenv';

// NODE_ENV가 지정되지 않았으면 기본값은 'dev'
const env = process.env.NODE_ENV || 'dev';

// 현재 파일(src/config/index.ts)과 같은 폴더에 있는 .env.{환경} 파일 로드
const envFilePath = path.resolve(process.cwd(), `.env.${env}`);
const result = dotenv.config({ path: envFilePath });

if (result.error) {
  console.warn(`[Config Warning] 환경변수 파일을 찾을 수 없습니다: ${envFilePath}`);
}

// TODO
export interface AppConfig {
  env: string;
  isDev: boolean;
  isProd: boolean;
  port: number;
  db: {
    host: string;
    user: string;
    pass: string;
    port: number;
    schema: string;
  };
  logLevel: string;
  jwt_secret: string;
}

const config: AppConfig = {
  env,
  isDev: env === 'development' || env === 'dev',
  isProd: env === 'production' || env === 'prod',
  port: parseInt(process.env.PORT ?? '3000', 10),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    user: process.env.DB_USER ?? '',
    pass: process.env.DB_PASS ?? '',
    port: parseInt(process.env.DB_PORT ?? '3306', 10),
    schema: process.env.DB_SCHEMA ?? ''
  },
  logLevel: process.env.LOG_LEVEL || 'info',
  jwt_secret: process.env.JWT_SECRET ?? ''
};

export default config;