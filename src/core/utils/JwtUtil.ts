import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { AppError } from '@errors/AppError';
import type { JwtUserClaims } from '@auth/JwtTypes';

export type JwtAlgorithm = 'HS256' | 'HS384' | 'HS512';
export type JwtTokenType = 'access' | 'refresh';

export interface JwtCodecConfig {
  secret: string | Uint8Array;
  algorithm?: JwtAlgorithm;
  issuer?: string;
  audience?: string;
  accessExpiresIn?: string | number;   // 예: '15m', 900
  refreshExpiresIn?: string | number;  // 예: '14d', 1209600
  clockToleranceSec?: number;
  unauthorizedCode?: string;           // 기본 'UNAUTHORIZED'
}

export interface SignTokenOptions {
  expiresIn?: string | number;
  tokenType?: JwtTokenType;
  jti?: string;
}

export interface JwtCodec {
  signToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    options?: SignTokenOptions
  ) => Promise<string>;
  signAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    jti?: string
  ) => Promise<string>;
  signRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    jti?: string
  ) => Promise<string>;
  verifyToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string,
    expectedType?: JwtTokenType
  ) => Promise<TClaims>;
  verifyAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string
  ) => Promise<TClaims>;
  verifyRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string
  ) => Promise<TClaims>;
}

function toKey(secret: string | Uint8Array): Uint8Array {
  if (secret instanceof Uint8Array) return secret;
  return new TextEncoder().encode(secret);
}

export function createJwtCodec(config: JwtCodecConfig): JwtCodec {
  const key = toKey(config.secret);
  const alg = config.algorithm ?? 'HS256';
  const unauthorizedCode = config.unauthorizedCode ?? 'UNAUTHORIZED';

  async function signToken<TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    options: SignTokenOptions = {}
  ): Promise<string> {
    const { sub, roles, ...rest } = claims;
    const payload: JWTPayload = {
      ...rest,
      ...(roles !== undefined ? { roles } : {}),
      ...(options.tokenType ? { typ: options.tokenType } : {}),
    };

    const builder = new SignJWT(payload)
      .setProtectedHeader({ alg })
      .setSubject(sub)
      .setIssuedAt();

    if (config.issuer) builder.setIssuer(config.issuer);
    if (config.audience) builder.setAudience(config.audience);
    if (options.jti) builder.setJti(options.jti);

    const exp = options.expiresIn ?? config.accessExpiresIn ?? '15m';
    builder.setExpirationTime(exp);

    return builder.sign(key);
  }

  async function verifyToken<TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string,
    expectedType?: JwtTokenType
  ): Promise<TClaims> {
    try {
      const { payload } = await jwtVerify(token, key, {
        algorithms: [alg],
        issuer: config.issuer,
        audience: config.audience,
        clockTolerance: config.clockToleranceSec ?? 0,
      });

      if (!payload.sub) {
        throw new AppError('토큰 주체(sub)가 없습니다.', 401, unauthorizedCode);
      }

      if (expectedType && payload.typ !== expectedType) {
        throw new AppError('토큰 유형이 올바르지 않습니다.', 401, unauthorizedCode);
      }

      return {
        ...payload,
        sub: payload.sub,
        roles: Array.isArray(payload.roles)
          ? payload.roles.filter((role): role is string => typeof role === 'string')
          : undefined,
      } as TClaims;
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      throw new AppError(
        '유효하지 않거나 만료된 토큰입니다.',
        401,
        'TOKEN_EXPIRED'
      );
    }
  }

  return {
    signToken,
    signAccessToken: (claims, jti) =>
      signToken(claims, {
        expiresIn: config.accessExpiresIn ?? '15m',
        tokenType: 'access',
        jti,
      }),
    signRefreshToken: (claims, jti) =>
      signToken(claims, {
        expiresIn: config.refreshExpiresIn ?? '14d',
        tokenType: 'refresh',
        jti,
      }),
    verifyToken,
    verifyAccessToken: (token) => verifyToken(token, 'access'),
    verifyRefreshToken: (token) => verifyToken(token, 'refresh'),
  };
}

let defaultCodec: JwtCodec | null = null;

export function configureJwtCodec(config: JwtCodecConfig): JwtCodec {
  defaultCodec = createJwtCodec(config);
  return defaultCodec;
}

export function getJwtCodec(): JwtCodec {
  if (!defaultCodec) {
    throw new AppError('JWT 코덱이 초기화되지 않았습니다.', 500, 'JWT_NOT_CONFIGURED');
  }
  return defaultCodec;
}

export const jwtUtil = {
  signToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    options?: SignTokenOptions
  ) => getJwtCodec().signToken(claims, options),
  signAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    jti?: string
  ) => getJwtCodec().signAccessToken(claims, jti),
  signRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    claims: TClaims,
    jti?: string
  ) => getJwtCodec().signRefreshToken(claims, jti),
  verifyToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string,
    expectedType?: JwtTokenType
  ) => getJwtCodec().verifyToken<TClaims>(token, expectedType),
  verifyAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string
  ) => getJwtCodec().verifyAccessToken<TClaims>(token),
  verifyRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
    token: string
  ) => getJwtCodec().verifyRefreshToken<TClaims>(token),
};