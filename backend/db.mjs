import { Pool } from "pg";

const globalForDb = globalThis;

export const db =
  globalForDb.__snowlogPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3000,
    // 개발용 PGlite는 단일 연결로 질의 순서를 보장합니다.
    max: process.env.NODE_ENV === "production" ? 10 : 1,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__snowlogPool = db;
}
