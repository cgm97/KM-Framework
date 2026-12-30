import winston from 'winston';
import path from 'path';
import fs from 'fs';
import { requestContext } from '@context/RequestContext';

export type LoggerConfig = {
  level?: string;
  logDir?: string;
  filePrefix?: string;
  maxsize?: number;
  maxFiles?: number;
};

// Winston 로그 info 객체의 커스텀 속성 타입 정의
interface CustomLogInfo extends winston.Logform.TransformableInfo {
  timestamp?: string;
  method?: string;
  url?: string;
  data?: unknown;
  [key: symbol]: unknown;
}

// 현재 날짜를 "yyyyMMdd" 형식으로 가져오는 함수
const getDateString = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

// 커스텀 로그 포맷 정의
const customFormat = winston.format.printf((rawInfo) => {
  const info = rawInfo as CustomLogInfo;
  const { timestamp, level, method, url, message, traceId } = info;

  // Winston 내부 splat 심볼까지 안전하게 데이터 추출
  const splat = info[Symbol.for('splat')] as Array<{ data?: unknown }> | undefined;
  const rawData = info.data ?? splat?.[0]?.data;

  // 데이터가 실제로 존재하는지 확인 (null, undefined, 빈 객체 {}, 빈 배열 [] 제외)
  let cleanData: unknown = null;

  if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
    const filtered = Object.entries(rawData as Record<string, unknown>).reduce<Record<string, unknown>>(
      (acc, [key, val]) => {
        if (
          val !== undefined &&
          val !== null &&
          !(typeof val === 'object' && Object.keys(val as object).length === 0)
        ) {
          acc[key] = val;
        }
        return acc;
      },
      {}
    );

    if (Object.keys(filtered).length > 0) {
      cleanData = filtered;
    }
  } else if (Array.isArray(rawData) && rawData.length > 0) {
    cleanData = rawData;
  } else if (rawData !== undefined && rawData !== null && typeof rawData !== 'object') {
    cleanData = rawData;
  }

  const reqInfo = method && url ? `${method} ${url} ` : '';

  // 데이터가 있을 때만 2칸 들여쓰기로 포맷팅, 없으면 빈 문자열
  const dataStr = cleanData ? `\n${JSON.stringify(cleanData, null, 2)}` : '';

  return `[${timestamp}] ${traceId} [${level.toUpperCase()}] ${reqInfo}${String(message)}${dataStr}`;
});

const addTraceId = winston.format((info) => {
  info.traceId = requestContext.getTraceId() ?? '-';
  return info;
});

const baseFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.splat(),
  addTraceId(),
  customFormat
);

const buildTransports = (config: LoggerConfig = {}): winston.transport[] => {
  const level = config.level ?? process.env.LOG_LEVEL ?? 'info';
  const logDirectory = config.logDir ?? path.join(process.cwd(), 'logs');
  const filePrefix = config.filePrefix ?? 'app';

  if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory, { recursive: true });
  }

  return [
    new winston.transports.Console({ level }),
    new winston.transports.File({
      level,
      filename: path.join(logDirectory, `${filePrefix}_${getDateString()}.log`),
      maxsize: config.maxsize ?? 100000000, // 100MB
      maxFiles: config.maxFiles ?? 30,       // 최대 30일 보관
    }),
  ];
};

// import 시점에는 최소 설정으로 생성 (기존 logger 참조 유지)
const logger: winston.Logger = winston.createLogger({
  level: process.env.LOG_LEVEL ?? 'info',
  format: baseFormat,
  transports: [new winston.transports.Console({ level: process.env.LOG_LEVEL ?? 'info' })],
});

export function initLogger(config: LoggerConfig = {}): winston.Logger {
  const level = config.level ?? process.env.LOG_LEVEL ?? 'info';

  logger.configure({
    level,
    format: baseFormat,
    transports: buildTransports(config),
  });

  return logger;
}

export default logger;