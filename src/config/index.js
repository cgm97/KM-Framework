const path = require('path');
const dotenv = require('dotenv');

// NODE_ENV가 지정되지 않았으면 기본값은 'development'
const env = process.env.NODE_ENV || 'dev';

// 현재 파일(src/config/index.js)과 같은 폴더에 있는 .env.{환경} 파일 로드
const envFilePath = path.resolve(__dirname, `.env.${env}`);
const result = dotenv.config({ path: envFilePath });

if (result.error) {
  console.warn(`[Config Warning] 환경변수 파일을 찾을 수 없습니다: ${envFilePath}`);
}

module.exports = {
  env,
  isDev: env === 'development',
  isProd: env === 'production',
  port: parseInt(process.env.PORT, 10) || 3000,
  db: {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    pass: process.env.DB_PASS,
  },
  logLevel: process.env.LOG_LEVEL || 'info',
};