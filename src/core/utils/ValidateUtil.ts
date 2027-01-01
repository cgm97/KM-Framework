import { Request } from 'express';
import { z, ZodType } from 'zod';
// 스키마가 없으면 빈 객체({})로 처리하는 헬퍼
export interface RequestSchema {
  params?: ZodType;
  body?: ZodType;
  query?: ZodType;
}

type InferOrEmpty<T> = T extends ZodType ? z.infer<T> : {};

/**
 * Zod 스키마로부터 `params`, `body`, `query` 타입을 자동 추론하는 Express Request 타입
 * @example
 * req: AutoRequest<typeof schema>
 */
export type AutoRequest<T extends RequestSchema> = Omit<Request, 'validated'> & {
  validated: {
    params: InferOrEmpty<T['params']>;
    query: InferOrEmpty<T['query']>;
    body: InferOrEmpty<T['body']>;
  };
};

/**
 * Zod 스키마로부터 `body` DTO 타입을 추출해 줍니다.
 * @example
 * const login = async (dto: BodyDto<typeof LoginUserSchema>) => { ... }
 */
export type BodyDto<T extends { body: ZodType }> = z.infer<T['body']>;
/**
 * Zod 스키마로부터 `query` DTO 타입을 추출해 줍니다.
 * @example
 * const login = async (dto: QueryDto<typeof LoginUserSchema>) => { ... }
 */
export type QueryDto<T extends { query: ZodType }> = z.infer<T['query']>;
/**
 * Zod 스키마로부터 `params` DTO 타입을 추출해 줍니다.
 * @example
 * const login = async (dto: ParamsDto<typeof LoginUserSchema>) => { ... }
 */
export type ParamsDto<T extends { params: ZodType }> = z.infer<T['params']>;