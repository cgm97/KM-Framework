import { AsyncLocalStorage } from 'node:async_hooks';
import type { PoolConnection } from 'mysql2/promise';
import { AppError } from '@errors/AppError';

export interface RequestContext {
  requestId: string;
  traceId: string;
  txConn?: PoolConnection;
  sub?: string;
  roles?: string[];
  authMeta?: Record<string, string | number | boolean>;
}

export interface AuthContextUpdate {
  sub?: string;
  roles?: string[];
  authMeta?: Record<string, string | number | boolean>;
}

const storage = new AsyncLocalStorage<RequestContext>();

export const requestContext = {
  run: <T>(ctx: RequestContext, fn: () => T) => storage.run(ctx, fn),
  get: () => storage.getStore(),
  getRequestId: () => storage.getStore()?.requestId,
  getTraceId: () => storage.getStore()?.traceId,
  getTxConn: () => storage.getStore()?.txConn,
  getAuthMeta: () => storage.getStore()?.authMeta,
  setAuthMeta: (auth: AuthContextUpdate) => {
    const store = storage.getStore();
    if (!store) return;
    store.sub = auth.sub;
    store.roles = auth.roles;
    if (auth.authMeta !== undefined) {
      store.authMeta = auth.authMeta;
    }
  },
  getSub: (code = 'UNAUTHORIZED'): string => {
    const userId = storage.getStore()?.sub;
    if (!userId) {
      throw new AppError('사용자 정보가 없습니다.', 401, code);
    }
    return userId;
  },
  getRoles: () => storage.getStore()?.roles
};