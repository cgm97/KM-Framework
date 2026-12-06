import { Request } from 'express';
import { z, ZodType } from 'zod';

// validate 미들웨어가 받는 스키마 구조와 동일하게 정의
export interface RequestSchema {
  params?: ZodType;
  body?: ZodType;
  query?: ZodType;
}

// 스키마 객체를 넣으면 자동으로 params, body, query 타입을 추론해 Express Request에 매핑
export type AutoRequest<T extends RequestSchema> = Request<
  T['params'] extends ZodType ? z.infer<T['params']> : unknown,
  unknown,
  T['body'] extends ZodType ? z.infer<T['body']> : unknown,
  T['query'] extends ZodType ? z.infer<T['query']> : unknown
>;

// 서비스에서 쉽게 꺼내 쓰기 위한 헬퍼 타입 추가
export type BodyDto<T extends { body: ZodType }> = z.infer<T['body']>;
export type QueryDto<T extends { query: ZodType }> = z.infer<T['query']>;
export type ParamsDto<T extends { params: ZodType }> = z.infer<T['params']>;