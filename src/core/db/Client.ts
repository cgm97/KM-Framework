import mysql, { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { requestContext } from '@context/RequestContext';
import config from '@config';

// TODO
export const pool: Pool = mysql.createPool({
  host: config.db.host,
  port: Number(process.env.DB_PORT ?? 3306),
  user: config.db.user,
  password: config.db.pass,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
});

// 현재 트랜잭션이 있으면 그 conn을 쓰고, 없으면 pool 사용
export function getDbExecutor(): Pool | PoolConnection {
  return requestContext.getTxConn() ?? pool;
}

export async function queryRows<T extends RowDataPacket>(
  sql: string,
  params?: Record<string, unknown> | unknown[]
): Promise<T[]> {
  const [rows] = await getDbExecutor().execute<T[]>(sql, params as any);
  return rows;
}

export async function executeStmt(
  sql: string,
  params?: Record<string, unknown> | unknown[]
): Promise<ResultSetHeader> {
  const [result] = await getDbExecutor().execute<ResultSetHeader>(sql, params as any);
  return result;
}