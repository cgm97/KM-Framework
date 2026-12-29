import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { requestContext } from '@context/RequestContext';
import config from '@config';
import { AppError } from '@errors/AppError';
import logger from '@logger/Logger';

type DbParams = Record<string, unknown> | unknown[];

export const pool: Pool = mysql.createPool({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.pass,
    database: config.db.schema,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: true,
});

// 현재 트랜잭션이 있으면 그 conn을 쓰고, 없으면 pool 사용
export function getDbExecutor(): Pool | PoolConnection {
    return requestContext.getTxConn() ?? pool;
}

/**
 * 단건 조회
 * @param sql 
 * @param params 
 * @returns T
 */
export async function select<T extends Record<string, unknown>>(
    sql: string,
    params?: DbParams
): Promise<T | null> {
    queryLog(sql, params)
    const [rows] = await getDbExecutor().execute<(T & RowDataPacket)[]>(
        sql,
        params as never
    );

    if (rows.length > 1) {
        throw new AppError(
            `단건 조회 대상에 ${rows.length}건이 조회되었습니다.`,
            500,
            'TOO_MANY_ROWS'
        );
    }
    return rows[0] ?? null;
}

/**
 * 다건 조회
 * @param sql 
 * @param params 
 * @returns T
 */
export async function list<T extends Record<string, unknown>>(
    sql: string,
    params?: DbParams
): Promise<T[]> {
    queryLog(sql, params)
    const [rows] = await getDbExecutor().execute<(T & RowDataPacket)[]>(
        sql,
        params as never
    );

    return rows;
}

export async function executeStmt(
    sql: string,
    params?: Record<string, unknown> | unknown[]
): Promise<ResultSetHeader> {
    queryLog(sql, params)
    const [result] = await getDbExecutor().execute<ResultSetHeader>(sql, params as any);
    return result;
}

// 쿼리 로그 출력
function queryLog(sql: string, param?: Record<string, unknown> | unknown[]): void {
    if (!param) {
        logger.info(sql);
        return;
    }

    let formattedSql = sql;

    if (Array.isArray(param)) {
        let idx = 0;
        formattedSql = sql.replace(/\?/g, () =>
            idx < param.length ? formatValue(param[idx++]) : '?'
        );
    } else {
        formattedSql = sql.replace(/:([a-zA-Z0-9_]+)/g, (match, key: string) =>
            Object.prototype.hasOwnProperty.call(param, key)
                ? formatValue(param[key])
                : match
        );
    }

    logger.info(formattedSql);
}

function formatValue(val: unknown): string {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'number' || typeof val === 'bigint') return String(val);
    if (typeof val === 'boolean') return val ? '1' : '0';
    if (val instanceof Date) {
        return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
    }
    const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `'${str.replace(/'/g, "''")}'`;
}