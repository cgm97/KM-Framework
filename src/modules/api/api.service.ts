import { LoginUserSchema } from './api.schema';

export const login = async ( loginDto: BodyDto<typeof LoginUserSchema> ) => {

    console.log(loginDto)

  // TODO: 실제 DB 조회 및 비밀번호 검증, JWT 발급 로직 구현
  return {
    token: 'ABCD',
  };
};