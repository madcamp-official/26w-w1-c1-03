// 화면을 만들 때 쓸 예시 데이터를 넣습니다.
import { readFile } from "node:fs/promises";
import pg from "pg";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(await readFile(new URL("../db/seed.sql", import.meta.url), "utf8"));
  console.log("예시 데이터를 넣었습니다.");
} finally {
  await client.end();
}
