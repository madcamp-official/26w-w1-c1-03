import { useEffect, useState } from "react";

// 한 화면의 눈사람을 모아 한 번에 묻고, 답은 10분 동안 다시 씁니다.
const known = new Map();
let waiting = new Map();
async function send(batch) {
  const ids = [...batch.keys()];
  let found = {};
  try {
    const r = await fetch("/api/sky?ids=" + ids.join());
    if (r.ok) found = await r.json();
  } catch {
    // 날씨를 몰라도 기본 배경으로 보여 줍니다.
  }
  for (const [id, done] of batch) {
    if (!found[id]) known.delete(id);
    done(found[id] ?? null);
  }
}
// 이미 사라진 눈사람은 지금 날씨와 상관없으므로 기본 배경을 씁니다.
export function skyOf(p) {
  if (!p?.id || p.status === "사라짐") return Promise.resolve(null);
  const old = known.get(p.id);
  if (old && Date.now() - old.at < 600000) return old.sky;
  const sky = new Promise((done) => {
    if (!waiting.size)
      setTimeout(() => {
        const all = [...waiting];
        waiting = new Map();
        for (let i = 0; i < all.length; i += 100)
          send(new Map(all.slice(i, i + 100)));
      }, 30);
    waiting.set(p.id, done);
  });
  known.set(p.id, { at: Date.now(), sky });
  return sky;
}
export function useSky(p) {
  const [sky, set] = useState(null);
  const { id, status } = p;
  useEffect(() => {
    let live = true;
    skyOf({ id, status }).then((v) => live && set(v));
    return () => {
      live = false;
    };
  }, [id, status]);
  return sky;
}
