import type { AuthContextUpdate } from '@context/RequestContext';

/** JWT 확장 메타데이터 (만료 전까지 갱신되지 않는 스냅샷 용도만 권장) */
export type JwtAuthMeta = Record<string, string | number | boolean>;

export interface JwtUserClaims {
  /** 토큰 주체(보통 사용자 식별자, `sub` 클레임과 매핑) */
  sub: string;
  /** 인가/권한 판별에 쓰이는 역할 목록 */
  roles?: string[];

  /**
   * 앱별 확장 메타데이터(토큰 발급 시점의 스냅샷).
   * 만료 전까지 갱신되지 않으므로 빈번히 바뀌는 상태나 민감 정보는 넣지 않는 것을 권장한다.
   */
  authMeta?: JwtAuthMeta;
}

export type JwtVerifier<TUser extends JwtUserClaims = JwtUserClaims> = (
  token: string
) => Promise<TUser> | TUser;

export type AuthContextMapper<TUser extends JwtUserClaims = JwtUserClaims> = (
  claims: TUser
) => AuthContextUpdate;

export interface AuthMiddlewareOptions<TUser extends JwtUserClaims = JwtUserClaims> {
  verifyToken?: JwtVerifier<TUser>;
  optional?: boolean;

  /** 기본값: Bearer */
  scheme?: string;
  /** 기본값: UNAUTHORIZED */
  unauthorizedCode?: string;
  /** 기본값: FORBIDDEN */
  forbiddenCode?: string;
}