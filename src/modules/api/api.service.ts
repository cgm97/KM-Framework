import { AppError } from '@errors/AppError';
import { LoginUserSchema } from './api.schema';
import * as repository from '@api/api.repository';
import { createAuthMiddleware } from '@middlewares/Auth.middleware';
import { jwtUtil } from '@utils/JwtUtil'; // 실제 alias에 맞게 조정

export const login = async (
  loginDto: BodyDto<typeof LoginUserSchema>,
  userDto: QueryDto<typeof LoginUserSchema>
) => {
  const user = await repository.selectUserInfo(loginDto.email, loginDto.password);

  if (!user) {
    throw new AppError('이메일 또는 비밀번호가 올바르지 않습니다.', 401, 'UNAUTHORIZED');
  }

  const token = await jwtUtil.signAccessToken({
    sub: String(user.userId),
    roles: [user.status],
    authMeta: {
      userId: String(user.userId),
      name: user.name
    }
  });

  return { token };
};

export const selectMylnfo = async (userId: string) => {

  // const token = jwtUtil.verifyAccessToken("eyJhbGciOiJIUzI1NiJ9.eyJyb2xlcyI6WyLsoJXsp4Hsm5AiXSwidHlwIjoiYWNjZXNzIiwic3ViIjoiY2dtOTdAbmF2ZXIuY29tIiwiaWF0IjoxNzk4NjMwNTA5LCJpc3MiOiJLTSIsImF1ZCI6IktNLWFwaSIsImV4cCI6MTc5ODYzMTQwOX0.QSl-QqVxftvg3WaWQJu-g7_asJYCA3s92QJgBxt6aXc");

  // console.log(token)
  return { userId };
};