import { AppError } from "@errors/AppError";
import { Request, Response, NextFunction } from "express";
import { ZodType } from "zod";

type Schemas = {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
};

/**
 * Request값과 스키마 검증
 * route에서 검증
 * @param schemas : 정의된 스키마
 * 
 * @example 
 * router.post('/login', validate(LoginUserSchema), apiController.login);
 */
export const validate = (schemas: Schemas) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const targets: Array<keyof Schemas> = ["params", "query", "body"];
    const validatedData: Record<string, unknown> = {}; // 1. 통합 객체 생성

    for (const key of targets) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key]);

      if (!result.success) {
        const errorMessage = result.error.issues
          .map((issue) => `${issue.message}`)
          .join(", ");
        return next(new AppError(errorMessage, 400, `INVALID_REQUEST_${key.toUpperCase()}`));
      }

      // 기본값(.default)이나 타입 변환(.coerce, .transform)이 적용된 값으로 교체
      if (key === "query" && req.query && typeof result.data === "object") {
        Object.assign(req.query, result.data);
      } else {
        req[key] = result.data;
      }

      // 2. 검증 완료된 데이터 병합
      if (result.data && typeof result.data === "object") {
        Object.assign(validatedData, result.data);
      }
    }

    // 3. req.validated에 최종 할당
    req.validated = validatedData;
    next();
  };
};

export default validate;