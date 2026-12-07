import { AppError } from "@errors/AppError";
import { Request, Response, NextFunction } from "express";
import { ZodType, z } from "zod";

type Schemas = {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
};

/**
 * Request값과 스키마 검증
 * 검증 결과는 req.validated.body / query / params 로 분리되어 저장됨
 *
 * @example
 * router.post('/login', validate({ body: LoginUserSchema }), apiController.login);
 */
export const validate = (schemas: Schemas) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const targets: Array<keyof Schemas> = ["params", "query", "body"];
    const validatedData: Partial<Record<keyof Schemas, unknown>> = {};

    for (const key of targets) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key]);

      if (!result.success) {
        const errorMessage = result.error.issues
          .map((issue) => issue.message)
          .join(", ");
        return next(
          new AppError(errorMessage, 400, `INVALID_REQUEST_${key.toUpperCase()}`)
        );
      }

      // 검증 결과를 key별로 분리 저장
      validatedData[key] = result.data;

      // 기존처럼 req 원본도 변환된 값으로 교체하고 싶다면 유지
      if (key === "query" && req.query && typeof result.data === "object") {
        Object.assign(req.query, result.data);
      } else {
        req[key] = result.data as any;
      }
    }

    req.validated = validatedData;
    next();
  };
};

export default validate;