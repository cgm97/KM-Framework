import { AppError } from '@errors/AppError';
import { LoginUserSchema } from './api.schema';
import * as repository from '@api/api.repository';

export const login = async ( loginDto: BodyDto<typeof LoginUserSchema>, userDto: QueryDto<typeof LoginUserSchema> ) => {

    // console.log(loginDto);
    // console.log(userDto.userId);


  const user = await repository.selectUserInfo(loginDto.email, loginDto.password);

  // TODO: 실제 DB 조회 및 비밀번호 검증, JWT 발급 로직 구현
  return {
    token: user?.name,
  };
};