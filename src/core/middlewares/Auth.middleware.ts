import type { RequestHandler } from 'express';
import { AppError } from '@errors/AppError';
import { requestContext } from '@context/RequestContext';
import type { AuthMiddlewareOptions, JwtUserClaims, JwtVerifier } from '@auth/JwtTypes';
import { jwtUtil } from '@utils/JwtUtil';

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

export function createAuthMiddleware<TUser extends JwtUserClaims = JwtUserClaims>(
  options: AuthMiddlewareOptions<TUser> = {}
): RequestHandler {
  const scheme = options.scheme ?? 'Bearer';
  const unauthorizedCode = options.unauthorizedCode ?? 'UNAUTHORIZED';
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
console.log(claims)
      const contextUpdate = options.toContext
        ? options.toContext(claims)
        : {
            sub: claims.sub,
            roles: claims.roles,
          };

      requestContext.setAuth(contextUpdate);

      return next();
    } catch (err) {
        console.log(err)
      if (err instanceof AppError) {
        return next(err);
      }
      return next(
        new AppError('유효하지 않거나 만료된 토큰입니다.', 401, "TOKEN_EXPIRED")
      );
    }
  };
}

export function requireRoles(
  ...allowedRoles: string[]
): RequestHandler {
  const forbiddenCode = 'FORBIDDEN';

  return (req, _res, next) => {
    const roles = req.user?.roles ?? requestContext.getRoles() ?? [];
    const hasRole = allowedRoles.some((role) => roles.includes(role));

    if (!hasRole) {
      return next(new AppError('접근 권한이 없습니다.', 403, forbiddenCode));
    }
    return next();
  };
}

export const authenticate = createAuthMiddleware();