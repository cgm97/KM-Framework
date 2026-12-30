import { Response, NextFunction } from 'express';
import * as apiService from '@api/api.service';
import { LoginUserSchema } from './api.schema';
import { requestContext } from '@context/RequestContext';

export const login = async (req: AutoRequest<typeof LoginUserSchema>, res: Response, next: NextFunction) => {

    // 1. 요청 데이터 추출 (validate 미들웨어를 통과해 타입 보장됨)
    // const { email, password } = req.validated.body;
    // const { userId } = req.validated.query;
    // const { includePosts } = req.validated.params;

    // 2. 비즈니스 로직은 서비스 전달(예시)
    const output = await apiService.login(req.validated.body, req.validated.query);
    
    // throw new Error();

    // 3. 표준 레이아웃으로 응답 반환
    res.success(output, '로그인에 성공했습니다.');
};


export const selectMylnfo = async (req: AutoRequest<typeof LoginUserSchema>, res: Response, next: NextFunction) => {

    // 1. 요청 데이터 추출 (validate 미들웨어를 통과해 타입 보장됨)
    // const { email, password } = req.validated.body;
    // const { userId } = req.validated.query;
    // const { includePosts } = req.validated.params;

    // 2. 비즈니스 로직은 서비스 전달(예시)
    const output = await apiService.selectMylnfo(requestContext.getSub());
    
    // throw new Error();

    // 3. 표준 레이아웃으로 응답 반환
    res.success(output, '로그인에 성공했습니다.');
};