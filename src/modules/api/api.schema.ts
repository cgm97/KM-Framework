import { z } from "zod";

// export const GetUserSchema = {
//   query: z.object({
//     userId: z.coerce.number().int().positive("유효한 사용자 ID가 아닙니다."),
//   }),
// };

// export const GetUserSchemaParams = {
//   params: z.object({
//     includePosts: z.enum(["true", "false"]).optional().default("false"),
//   })
// };

/**
 * 로그인 스키마
 */
export const LoginUserSchema = {
  body: z.object({
    email: z.email("올바른 이메일 형식이 아닙니다."),
    password: z.string().min(1, "비밀번호를 입력해주세요."), // () 괄호 추가
  }),
  query: z.object({
    userId: z.coerce.number().int().positive("유효한 사용자 ID가 아닙니다."),
  }),
};

export default {
  LoginUserSchema
}