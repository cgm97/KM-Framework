import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { requestContext } from '@context/RequestContext';
import { AppError } from '@errors/AppError';
import logger from '@logger/Logger';

export type DbParams = Record<string, unknown> | unknown[];

export type DbConfig = {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    waitForConnections?: boolean;
    connectionLimit?: number;
    namedPlaceholders?: boolean;
};

let pool: Pool | null = null;

export function initDb(config: DbConfig): Pool {
    pool = mysql.createPool({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        waitForConnections: config.waitForConnections ?? true,
        connectionLimit: config.connectionLimit ?? 10,
        namedPlaceholders: config.namedPlaceholders ?? true,
    });
    return pool;
}

export function getPool(): Pool {
    if (!pool) {
        throw new Error('DB Pool이 초기화되지 않았습니다. initDb() 또는 initFramework()를 먼저 호출하세요.');
    }
    return pool;
}

// 현재 트랜잭션이 있으면 그 conn을 쓰고, 없으면 pool 사용
export function getDbExecutor(): Pool | PoolConnection {
    return requestContext.getTxConn() ?? getPool();
}

/**
 * 단건 조회
 */
export async function select<T extends Record<string, unknown>>(
    sql: string,
    params?: DbParams
): Promise<T | null> {
    queryLog(sql, params);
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
 */
export async function list<T extends Record<string, unknown>>(
    sql: string,
    params?: DbParams
): Promise<T[]> {
    queryLog(sql, params);
    const [rows] = await getDbExecutor().execute<(T & RowDataPacket)[]>(
        sql,
        params as never
    );

    return rows;
}

export async function executeStmt(
    sql: string,
    params?: DbParams
): Promise<ResultSetHeader> {
    queryLog(sql, params);
    const [result] = await getDbExecutor().execute<ResultSetHeader>(sql, params as never);
    return result;
}

// 쿼리 로그 출력
function queryLog(sql: string, param?: DbParams): void {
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