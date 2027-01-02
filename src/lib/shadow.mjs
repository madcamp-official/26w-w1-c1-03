import { grow } from "./erase.mjs";

// 이 크기로 줄여서 살핍니다. 눈의 잔무늬가 사라지고 빨라집니다.
const SIDE = 360;
// 햇빛을 받은 바닥 밝기의 이 사이면 그림자로 봅니다.
const DARK = 0.12,
  LIT = 0.8;
// 사람 넓이의 이 배수보다 넓으면 나무 그늘이나 산그늘로 보고 그대로 둡니다.
const WIDEST = 1.2,
  LEAST = 0.02;

/** 사람 mask의 발치에 이어진 그림자를 1로 표시합니다. 찾지 못하면 모두 0입니다. */
export function findShadows(rgba, width, height, mask) {
  const k = Math.max(1, Math.max(width, height) / SIDE),
    w = Math.max(1, Math.floor(width / k)),
    h = Math.max(1, Math.floor(height / k)),
    n = w * h;
  const at = (i) =>
    Math.min(height - 1, Math.floor(((i / w) | 0) * k + k / 2)) * width +
    Math.min(width - 1, Math.floor((i % w) * k + k / 2));
  const sum = [0, 1, 2].map(() => new Float32Array(n)),
    count = new Float32Array(n);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i =
          Math.min(h - 1, Math.floor(y / k)) * w +
          Math.min(w - 1, Math.floor(x / k)),
        o = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) sum[c][i] += rgba[o + c];
      count[i]++;
    }
  const who = new Uint8Array(n),
    light = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    for (const s of sum) s[i] /= count[i];
    light[i] = 0.3 * sum[0][i] + 0.59 * sum[1][i] + 0.11 * sum[2][i];
    who[i] = mask[at(i)];
  }
  const shade = new Uint8Array(n),
    seen = new Uint8Array(n);
  for (let s = 0; s < n; s++) {
    if (!who[s] || seen[s]) continue;
    const body = spread([s], (i) => who[i] && !seen[i], seen, w, h);
    if (body.length < n * 0.001) continue;
    let left = w,
      right = 0,
      top = h,
      low = 0;
    for (const i of body) {
      const x = i % w,
        y = (i / w) | 0;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      low = Math.max(low, y);
    }
    // 발이 사진 밖에 있으면 눈사람의 그늘과 구별할 수 없어 그대로 둡니다.
    if (low >= h - 2) continue;
    const tall = low - top + 1,
      reach = Math.max(tall, right - left);
    // 발 주변에서 햇빛을 받은 바닥의 색을 잽니다.
    const ground = [];
    for (
      let y = Math.max(0, Math.round(top + tall * 0.6));
      y < Math.min(h, low + tall * 0.6);
      y++
    )
      for (
        let x = Math.max(0, Math.round(left - reach));
        x < Math.min(w, right + reach);
        x++
      )
        if (!who[y * w + x]) ground.push(y * w + x);
    if (ground.length < 50) continue;
    ground.sort((a, b) => light[a] - light[b]);
    const bright = ground.slice(
      Math.floor(ground.length * 0.7),
      Math.ceil(ground.length * 0.9),
    );
    const lit = sum.map(
      (c) => bright.reduce((t, i) => t + c[i], 0) / bright.length,
    );
    const base = 0.3 * lit[0] + 0.59 * lit[1] + 0.11 * lit[2];
    const dim = (i) => {
      const p = light[i] / base;
      if (p < DARK || p > LIT) return false;
      // 그림자는 바닥보다 어둡고 조금 푸를 뿐, 붉거나 진한 색이 되지 않습니다.
      const [r, g, b] = sum.map((c, j) => c[i] / lit[j] / p);
      return r < b * 1.1 + 0.05 && Math.abs(g - 1) < 0.15;
    };
    const near = (i) => {
      const x = i % w,
        y = (i / w) | 0;
      return (
        y > low - tall * 0.25 &&
        y < low + reach * 2 &&
        x > left - reach * 2.5 &&
        x < right + reach * 2.5
      );
    };
    const feet = body.filter((i) => ((i / w) | 0) > low - tall * 0.3);
    const mine = new Uint8Array(n);
    const found = spread(
      feet,
      (i) => !who[i] && near(i) && dim(i),
      mine,
      w,
      h,
    ).filter((i) => !who[i]);
    if (
      found.length > body.length * WIDEST ||
      found.length < body.length * LEAST
    )
      continue;
    for (const i of found) shade[i] = 1;
  }
  // 흐린 가장자리까지 넓혀, 그림자 테두리가 남지 않게 합니다.
  const wide = shade.some(Boolean) ? grow(shade, w, h, 3) : shade;
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      out[y * width + x] =
        wide[
          Math.min(h - 1, Math.floor(y / k)) * w +
            Math.min(w - 1, Math.floor(x / k))
        ];
  return out;
}

// 시작점에서 상하좌우로 이어진 곳을 모읍니다.
function spread(from, ok, seen, w, h) {
  const all = [...from];
  for (const i of all) seen[i] = 1;
  for (let n = 0; n < all.length; n++) {
    const i = all[n],
      x = i % w,
      y = (i / w) | 0;
    for (const [j, inside] of [
      [i - 1, x > 0],
      [i + 1, x < w - 1],
      [i - w, y > 0],
      [i + w, y < h - 1],
    ])
      if (inside && !seen[j] && ok(j)) {
        seen[j] = 1;
        all.push(j);
      }
  }
  return all;
}
