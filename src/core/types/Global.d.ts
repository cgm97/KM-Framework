import 'express';
import type { ZodType } from 'zod';

declare global {
  namespace Express {

    interface Request {
      validated: any;
      user: any;
    }

    interface Response {
      /**
       * 표준 성공 응답을 반환합니다.
       * @param data 응답 페이로드 데이터 (기본값: null)
       * @param message 클라이언트 안내 메시지 (기본값: "정상적으로 처리되었습니다.")
       * @param statusCode HTTP 상태 코드 (기본값: 200)
       * @example
       * res.success({ userId: 1 }, '조회에 성공했습니다.');
       * res.success(createdUser, '생성 완료', 201);
       */
      success: <T = any>(
        data?: T | null,
        message?: string,
        statusCode?: number
      ) => Response;

      /**
       * 표준 실패 응답을 반환합니다. (일반적으로는 `next(new AppError(...))` 사용 권장)
       * @param message 에러 메시지
       * @param statusCode HTTP 상태 코드 (기본값: 400 또는 500)
       * @param code 비즈니스 에러 식별 코드 (예: "NOT_FOUND_PAGE")
       * @param data 추가 에러 상세 데이터 (선택)
       * @example
       * res.fail('요청하신 페이지가 없습니다.', 404, 'NOT_FOUND_PAGE');
       */
      fail: <T = any>(
        message?: string,
        statusCode?: number,
        code?: string,
        data?: T | null
      ) => Response;
    }
  }
}

export { };