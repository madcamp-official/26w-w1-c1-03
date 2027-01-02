import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const dynamic = "force-static";
export async function GET() {
  const dist = join(process.cwd(), "node_modules/maplibre-gl");
  const [worker, license] = await Promise.all([
    readFile(join(dist, "dist/maplibre-gl-worker.mjs"), "utf8"),
    readFile(join(dist, "LICENSE.txt"), "utf8"),
  ]);
  return new Response("/*" + license + "*/\n" + worker, {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
