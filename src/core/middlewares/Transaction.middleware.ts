import type { Request, Response, NextFunction } from 'express';
import type { PoolConnection } from 'mysql2/promise';
import { pool } from '@db/Client';
import { requestContext } from '@context/RequestContext';
import { AppError } from '@errors/AppError'; // 실제 경로에 맞게 조정
import logger from '@logger/Logger';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function transactionHandler(options?: { allMethods?: boolean }) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!options?.allMethods && !WRITE_METHODS.has(req.method.toUpperCase())) {
      return next();
    }

    const baseCtx = requestContext.get();
    if (!baseCtx) {
      return next(new AppError('RequestContext가 초기화되지 않았습니다.', 500, 'CONTEXT_MISSING'));
    }

    let conn: PoolConnection;
    try {
      conn = await pool.getConnection();
    } catch (err) {
      return next(err);
    }

    try {
      await conn.beginTransaction();
    } catch (err) {
      conn.release();
      return next(err);
    }

    let settled = false;

    const finalize = async (mode: 'commit' | 'rollback') => {
      if (settled) return;
      settled = true;

      try {
        if (mode === 'commit') {
          await conn.commit();
        } else {
          await conn.rollback();
        }
      } catch (err) {
        logger.error('tx finalize failed', { mode, err });
      } finally {
        conn.release();
      }
    };

    res.locals.commitTx = () => finalize('commit');
    res.locals.rollbackTx = () => finalize('rollback');

    res.on('finish', () => {
      const mode = res.locals.txShouldRollback || res.statusCode >= 400 ? 'rollback' : 'commit';
      void finalize(mode);
    });

    res.on('close', () => {
      if (!res.writableFinished) {
        void finalize('rollback');
      }
    });

    res.on('error', () => {
      void finalize('rollback');
    });

    requestContext.run(
      {
        ...baseCtx,
        txConn: conn,
      },
      () => {
        next();
      }
    );
  };
}