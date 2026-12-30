import type { AuthContextUpdate } from '@context/RequestContext';

export interface JwtUserClaims {
  sub: string;
  roles?: string[];
  [key: string]: unknown;
}

export type JwtVerifier<TUser extends JwtUserClaims = JwtUserClaims> = (
  token: string
) => Promise<TUser> | TUser;

export type AuthContextMapper<TUser extends JwtUserClaims = JwtUserClaims> = (
  claims: TUser
) => AuthContextUpdate;

export interface AuthMiddlewareOptions<TUser extends JwtUserClaims = JwtUserClaims> {
  verifyToken?: JwtVerifier<TUser>;
  toContext?: AuthContextMapper<TUser>;
  optional?: boolean;
  scheme?: string;
  unauthorizedCode?: string;
  forbiddenCode?: string;
}