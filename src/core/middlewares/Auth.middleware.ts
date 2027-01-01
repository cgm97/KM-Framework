import type { RequestHandler } from 'express';
import { AppError } from '@errors/AppError';
import { requestContext } from '@context/RequestContext';
import type { AuthMiddlewareOptions, JwtUserClaims, JwtVerifier } from '@auth/JwtTypes';
import { jwtUtil } from '@utils/JwtUtil';

/** `requireRoles` 인가 실패 시 적용할 옵션 */
export interface RequireRolesOptions {
  /** 권한 부족 시 반환할 에러 코드 (기본값: 'FORBIDDEN') */
  forbiddenCode?: string;
  /** 권한 부족 시 반환할 메시지 (기본값: '접근 권한이 없습니다.') */
  message?: string;
}

/** Jwt Auth 기본 인증 설정 */
export interface AuthFrameworkDefaults
  extends Pick<AuthMiddlewareOptions, 'scheme' | 'unauthorizedCode' | 'forbiddenCode'> {
}

const DEFAULT_SCHEME = 'Bearer';
const DEFAULT_UNAUTHORIZED_CODE = 'UNAUTHORIZED';
const DEFAULT_FORBIDDEN_CODE = 'FORBIDDEN';

let defaultAuthConfig: AuthFrameworkDefaults = {};

/**
 * `initFramework`에서 호출해 인증 미들웨어 기본 옵션을 등록한다.
 * 라우트별 `createAuthMiddleware(options)` 인자가 항상 우선한다.
 */
export function configureAuthMiddleware(config: AuthFrameworkDefaults): void {
  defaultAuthConfig = { ...config };
}

/** 테스트 격리용 기본 인증 설정 초기화 */
export function resetAuthMiddlewareConfig(): void {
  defaultAuthConfig = {};
}

function extractBearerToken(
  headerValue: string | undefined,
  scheme: string
): string | null {
  if (!headerValue) return null;
  const parts = headerValue.trim().split(/\s+/);
  if (parts.length !== 2) return null;

  const [prefix, token] = parts;
  if (prefix.toLowerCase() !== scheme.toLowerCase()) return null;
  return token || null;
}

function isJwtExpiredError(err: unknown): boolean {
  let current: unknown = err;
  const visited = new Set<unknown>();

  while (current && typeof current === 'object' && !visited.has(current)) {
    visited.add(current);
    const record = current as { code?: unknown; name?: unknown; cause?: unknown };

    if (record.code === 'ERR_JWT_EXPIRED' || record.name === 'JWTExpired') {
      return true;
    }
    current = record.cause;
  }

  return false;
}

/**
 * JWT 인증 미들웨어를 생성한다.
 * 우선순위: `options` > `configureAuthMiddleware` 기본값 > 내장 기본값
 */
export function createAuthMiddleware<TUser extends JwtUserClaims = JwtUserClaims>(
  options: AuthMiddlewareOptions<TUser> = {}
): RequestHandler {
  const scheme = options.scheme ?? defaultAuthConfig.scheme ?? DEFAULT_SCHEME;
  const unauthorizedCode =
    options.unauthorizedCode ??
    defaultAuthConfig.unauthorizedCode ??
    DEFAULT_UNAUTHORIZED_CODE;
  const verifyToken: JwtVerifier<TUser> =
  options.verifyToken ?? ((token) => jwtUtil.verifyAccessToken<TUser>(token));

  return async (req, _res, next) => {
    try {
      const token = extractBearerToken(req.headers.authorization, scheme);

      if (!token) {
        if (options.optional) {
          return next();
        }
        return next(new AppError('인증 토큰이 필요합니다.', 401, unauthorizedCode));
      }

      const claims = await verifyToken(token);
      req.user = claims;

      requestContext.setAuthMeta({
        sub: claims.sub,
        roles: claims.roles,
        authMeta: claims.authMeta,
      });

      return next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }

      if (isJwtExpiredError(err)) {
        return next(new AppError('만료된 토큰입니다.', 401, 'TOKEN_EXPIRED'));
      }

      return next(new AppError('유효하지 않은 토큰입니다.', 401, unauthorizedCode));
    }
  };
}

/**
 * 역할 기반 인가 가드.
 * - `requireRoles('ADMIN', 'MANAGER')`
 * - `requireRoles(['ADMIN'], { forbiddenCode: 'ADMIN_ONLY' })`
 */
export function requireRoles(
  rolesOrFirst: string | readonly string[],
  ...rest: Array<string | RequireRolesOptions>
): RequestHandler {
  let allowedRoles: string[];
  let roleOptions: RequireRolesOptions = {};

  if (Array.isArray(rolesOrFirst)) {
    allowedRoles = [...rolesOrFirst];
    const maybeOptions = rest[0];
    if (maybeOptions && typeof maybeOptions === 'object') {
      roleOptions = maybeOptions;
    }
  } else {
    const last = rest[rest.length - 1];
    if (last && typeof last === 'object') {
      roleOptions = last;
      allowedRoles = [rolesOrFirst as string, ...(rest.slice(0, -1) as string[])];
    } else {
      allowedRoles = [rolesOrFirst as string, ...(rest as string[])];
    }
  }

  const forbiddenCode =
    roleOptions.forbiddenCode ??
    defaultAuthConfig.forbiddenCode ??
    DEFAULT_FORBIDDEN_CODE;
  const message = roleOptions.message ?? '접근 권한이 없습니다.';

  return (req, _res, next) => {
    const roles = req.user?.roles ?? requestContext.getRoles() ?? [];
    const hasRole = allowedRoles.some((role) => roles.includes(role));

    if (!hasRole) {
      return next(new AppError(message, 403, forbiddenCode));
    }
    return next();
  };
}

/** 필수 JWT 인증 미들웨어 (호출 시점의 `initFramework` 기본 옵션을 반영) */
export const authenticate: RequestHandler = (req, res, next) =>
  createAuthMiddleware()(req, res, next);

/** 선택적 JWT 인증 미들웨어 (토큰이 없으면 통과, 있으면 검증) */
export const optionalAuthenticate: RequestHandler = (req, res, next) =>
  createAuthMiddleware({ optional: true })(req, res, next);