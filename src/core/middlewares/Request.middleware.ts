// src/core/middlewares/RequestId.middleware.ts
import { randomUUID } from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { requestContext } from '@context/RequestContext';

export default function requestId(req: Request, res: Response, next: NextFunction) {
  const requestId = req.header('x-request-id') ?? "";
  const traceId = randomUUID();
  res.setHeader('x-request-id', requestId);
  res.setHeader('x-trace-id', traceId);
  requestContext.run({ 
        requestId: requestId,
        traceId: traceId
    }, () => next());
}