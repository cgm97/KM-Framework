import { AsyncLocalStorage } from 'node:async_hooks';

interface RequestContext {
  requestId: string;
  traceId: string;
  // 나중에 필요하면 userId 등을 추가
}

const storage = new AsyncLocalStorage<RequestContext>();

export const requestContext = {
  run: <T>(ctx: RequestContext, fn: () => T) => storage.run(ctx, fn),
  get: () => storage.getStore(),
  getRequestId: () => storage.getStore()?.requestId,
  getTraceId: () => storage.getStore()?.traceId,
};