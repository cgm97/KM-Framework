import { Response, NextFunction } from 'express';
import * as apiService from '@api/api.service';
import { LoginUserSchema } from './api.schema';

export const login = async (req: AutoRequest<typeof LoginUserSchema>, res: Response, next: NextFunction) => {
    try {
        // 1. 요청 데이터 추출 (validate 미들웨어를 통과해 타입 보장됨)
        // const { email, password } = req.validated;

        // 2. 비즈니스 로직은 서비스 전달
        const output = await apiService.login(req.validated);

        // 3. 표준 레이아웃으로 응답 반환
        res.success(output, '로그인에 성공했습니다.');
    } catch (error) {
        next(error); // 전역 에러 핸들러로 전달
    }
};
