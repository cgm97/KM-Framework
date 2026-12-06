import { Request } from 'express';
import { z, ZodType } from 'zod';

export interface RequestSchema {
  params?: ZodType;
  body?: ZodType;
  query?: ZodType;
}

// 스키마가 없으면 빈 객체({})로 처리하는 헬퍼
type InferOrEmpty<T> = T extends ZodType ? z.infer<T> : {};

// 기존 Request의 느슨한 validated를 제거하고 스키마 기반 validated를 주입
export type AutoRequest<T extends RequestSchema> = Omit<
  Request<
    InferOrEmpty<T['params']>,
    unknown,
    InferOrEmpty<T['body']>,
    InferOrEmpty<T['query']>
  >,
  'validated'
> & {
  /** 검증 및 변환이 완료된 통합 요청 데이터 */
  validated: InferOrEmpty<T['params']> &
    InferOrEmpty<T['query']> &
    InferOrEmpty<T['body']>;
};

export type BodyDto<T extends { body: ZodType }> = z.infer<T['body']>;
export type QueryDto<T extends { query: ZodType }> = z.infer<T['query']>;
export type ParamsDto<T extends { params: ZodType }> = z.infer<T['params']>;
