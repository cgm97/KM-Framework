import { AppError } from "@errors/AppError";
import { Request, Response, NextFunction } from "express";
import { z, ZodType } from "zod";

type Schemas = {
    body?: ZodType;
    query?: ZodType;
    params?: ZodType;
};

export const validate = (schemas: Schemas) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const targets: Array<keyof Schemas> = ["params", "query", "body"];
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
            req[key] = result.data;
        }
        next();
    };
};
export default validate;