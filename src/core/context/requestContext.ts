import { AsyncLocalStorage } from 'node:async_hooks';
import type { PoolConnection } from 'mysql2/promise';

export interface RequestContext {
  requestId: string;
  traceId: string;
  txConn?: PoolConnection;
}

const storage = new AsyncLocalStorage<RequestContext>();

export const requestContext = {
  run: <T>(ctx: RequestContext, fn: () => T) => storage.run(ctx, fn),
  get: () => storage.getStore(),
  getRequestId: () => storage.getStore()?.requestId,
  getTraceId: () => storage.getStore()?.traceId,
  getTxConn: () => storage.getStore()?.txConn,
};