// 개발용 PostgreSQL을 켭니다. 설치 없이 돌아가는 PGlite를 쓰고, 데이터는 .pgdata 폴더에 저장합니다.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const { hostname, port } = new URL(process.env.DATABASE_URL);
if (!["127.0.0.1", "localhost"].includes(hostname)) {
  console.error("DATABASE_URL이 이 컴퓨터의 주소가 아니라서 개발용 DB를 켜지 않았습니다.");
  process.exit(1);
}

const db = await PGlite.create("./.pgdata");
const server = new PGLiteSocketServer({
  db,
  host: "127.0.0.1",
  port: Number(port || 5432),
  maxConnections: 20,
});
await server.start();
console.log(`개발용 DB가 켜졌습니다 (포트 ${port || 5432}). 이 창을 닫지 마세요. 끄려면 Ctrl+C`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    await db.close();
    process.exit(0);
  });
}
