import { Pool } from "pg";

// 개발 중 코드가 다시 불러와져도 연결을 새로 만들지 않도록 하나만 만들어 둡니다.
const globalForDb = globalThis as unknown as { pool?: Pool };

export const db =
  globalForDb.pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 3000,
    // 개발용 PGlite는 여러 연결의 질의를 섞어 처리해 저장이 어긋날 수 있어 하나만 씁니다.
    max: process.env.NODE_ENV === "production" ? 10 : 1,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pool = db;
