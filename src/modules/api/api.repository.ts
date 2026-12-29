import { select } from '@db/Client';

type UserInfo = {
  userId: number;
  name: string;
  status: string;
};

export const selectUserInfo = async (userId: string, userPw: string) => {

  const user = await select<UserInfo>(
    'SELECT userId, name, status FROM users WHERE userId = :userId',
    { userId }
  );

  return user;
}; 