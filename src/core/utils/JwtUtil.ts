import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { AppError } from '@errors/AppError';
import type { JwtUserClaims } from '@auth/JwtTypes';

/** 지원하는 HMAC 계열 JWT 서명 알고리즘 */
export type JwtAlgorithm = 'HS256' | 'HS384' | 'HS512';

/** 토큰 용도 구분(Access / Refresh) */
export type JwtTokenType = 'access' | 'refresh';

/** JWT 코덱 초기화 설정 */
export interface JwtCodecConfig {
    /** 서명·검증용 시크릿 키(문자열 또는 바이트 배열) */
    secret: string | Uint8Array;
    /** 서명 알고리즘 'HS256' | 'HS384' | 'HS512' (기본값: 'HS256') */
    algorithm?: JwtAlgorithm;
    /** 토큰 발급자(`iss`) 검증/주입 값 */
    issuer?: string;
    /** 토큰 대상(`aud`) 검증/주입 값 */
    audience?: string;
    /** Access Token 만료 시간 (기본값: '15m', 예: '15m' 또는 초 단위 숫자) */
    accessExpiresIn?: string | number;
    /** Refresh Token 만료 시간 (기본값: '14d', 예: '14d' 또는 초 단위 숫자) */
    refreshExpiresIn?: string | number;
    /** 만료/발급 시각 오차 허용치(초, 기본값: 0) */
    clockToleranceSec?: number;
    /** 일반 인증 실패 시 반환할 에러 코드 (기본값: 'UNAUTHORIZED') */
    unauthorizedCode?: string;
}

/** 토큰 발급 시 덮어쓸 수 있는 옵션 */
export interface SignTokenOptions {
    /** 만료 시간 (미지정 시 코덱 기본값 사용) */
    expiresIn?: string | number;
    /** 페이로드 `typ` 클레임 값 */
    tokenType?: JwtTokenType;
    /** 토큰 고유 식별자(`jti`) */
    jti?: string;
}

/** JWT 발급·검증 코덱 인터페이스 */
export interface JwtCodec {
    /** 공통 클레임/옵션 기반 JWT 발급 */
    signToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        claims: TClaims,
        options?: SignTokenOptions
    ) => Promise<string>;
    /** Access Token 발급 래퍼 (기본 15m, `typ: 'access'`) */
    signAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        claims: TClaims,
        jti?: string
    ) => Promise<string>;
    /** Refresh Token 발급 래퍼 (기본 14d, `typ: 'refresh'`) */
    signRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        claims: TClaims,
        jti?: string
    ) => Promise<string>;
    /** JWT 서명·클레임·타입 검증 */
    verifyToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        token: string,
        expectedType?: JwtTokenType
    ) => Promise<TClaims>;
    /** Access Token 전용 검증 래퍼 */
    verifyAccessToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        token: string
    ) => Promise<TClaims>;
    /** Refresh Token 전용 검증 래퍼 */
    verifyRefreshToken: <TClaims extends JwtUserClaims = JwtUserClaims>(
        token: string
    ) => Promise<TClaims>;
}

/** 문자열 시크릿을 jose 서명용 Uint8Array 키로 변환 */
function toKey(secret: string | Uint8Array): Uint8Array {
    if (secret instanceof Uint8Array) return secret;
    return new TextEncoder().encode(secret);
}

/**
 * jose 예외 및 중첩 `cause` 체인을 순회해 만료 에러(`ERR_JWT_EXPIRED` / `JWTExpired`) 여부를 판별
 * 순환 참조 방지를 위해 `visited` Set으로 추적한다.
 */
function isExpiredJoseError(err: unknown): boolean {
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

/** 설정을 바인딩한 JWT 코덱 인스턴스를 생성 */
export function createJwtCodec(config: JwtCodecConfig): JwtCodec {
    const key = toKey(config.secret);
    const alg = config.algorithm ?? 'HS256';
    const unauthorizedCode = config.unauthorizedCode ?? 'UNAUTHORIZED';

    /** 공통 JWT 서명 엔진 */
    async function signToken<TClaims extends JwtUserClaims = JwtUserClaims>(
        claims: TClaims,
        options: SignTokenOptions = {}
    ): Promise<string> {
        const { sub, roles, ...rest } = claims;

        // 빈 문자열·공백 주체 발급 차단
        if (!sub || !sub.trim()) {
            throw new AppError('토큰 주체(sub)는 비어 있을 수 없습니다.', 400, 'INVALID_SUBJECT');
        }

        // 표준/확장 클레임 조합 (`sub`, `iat`, `exp`, `iss`, `aud`, `jti`는 builder 메서드로 설정)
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

    /** 공통 JWT 검증 엔진 (서명·alg·iss·aud·exp·sub·typ 검증) */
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

            // Access/Refresh 토큰 혼용 방지
            if (expectedType && payload.typ !== expectedType) {
                throw new AppError('토큰 유형이 올바르지 않습니다.', 401, unauthorizedCode);
            }

            return {
                ...payload,
                sub: payload.sub,
                // 문자열 배열이 아닌 비정상 roles 값 필터링
                roles: Array.isArray(payload.roles)
                    ? payload.roles.filter((role): role is string => typeof role === 'string')
                    : undefined,
            } as TClaims;
        } catch (err) {
            // 이미 도메인 에러로 변환된 경우 그대로 전파
            if (err instanceof AppError) {
                throw err;
            }

            // 만료와 그 외 검증 실패(서명 오류, 포맷 오류, 클레임 불일치 등) 분리
            const expired = isExpiredJoseError(err);
            throw new AppError(
                expired ? '만료된 토큰입니다.' : '유효하지 않은 토큰입니다.',
                401,
                expired ? 'TOKEN_EXPIRED' : unauthorizedCode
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

/** 앱 부트스트랩에서 주입되는 기본 코덱 싱글톤 */
let defaultCodec: JwtCodec | null = null;

/** 기본 JWT 코덱 설정 및 반환 (`initFramework`에서 1회 호출) */
export function configureJwtCodec(config: JwtCodecConfig): JwtCodec {
    defaultCodec = createJwtCodec(config);
    return defaultCodec;
}

/** 기본 JWT 코덱 초기화 (주로 테스트 격리용) */
export function resetJwtCodec(): void {
    defaultCodec = null;
}

/** 초기화된 기본 JWT 코덱 조회 (미설정 시 500 `AppError`) */
export function getJwtCodec(): JwtCodec {
    if (!defaultCodec) {
        throw new AppError('JWT 코덱이 초기화되지 않았습니다.', 500, 'JWT_NOT_CONFIGURED');
    }
    return defaultCodec;
}

/** 전역 편의 파사드 (호출 시점마다 `getJwtCodec()`를 통해 현재 코덱 위임) */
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