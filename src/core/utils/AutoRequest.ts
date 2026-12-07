import { Request } from 'express';
import { z, ZodType } from 'zod';
// 스키마가 없으면 빈 객체({})로 처리하는 헬퍼
export interface RequestSchema {
  params?: ZodType;
  body?: ZodType;
  query?: ZodType;
}

type InferOrEmpty<T> = T extends ZodType ? z.infer<T> : {};
export type AutoRequest<T extends RequestSchema> = Omit<Request, 'validated'> & {
  validated: {
    params: InferOrEmpty<T['params']>;
    query: InferOrEmpty<T['query']>;
    body: InferOrEmpty<T['body']>;
  };
};

export type BodyDto<T extends { body: ZodType }> = z.infer<T['body']>;
export type QueryDto<T extends { query: ZodType }> = z.infer<T['query']>;
export type ParamsDto<T extends { params: ZodType }> = z.infer<T['params']>;