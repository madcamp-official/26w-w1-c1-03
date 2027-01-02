// 사진에서 가린 부분을 주변 모습으로 채웁니다. 모두 기기 안에서 계산하고 외부로 보내지 않습니다.
// 작은 크기에서 큰 크기로 올라가며 비슷한 조각을 찾는 PatchMatch 방식입니다.
const R = 3;
const WORK = 320;

const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** 마스크를 r픽셀만큼 넓힙니다. */
export function grow(mask, w, h, r) {
  const pass = (src, step, len, lines, next) => {
    const out = new Uint8Array(src.length);
    for (let l = 0; l < lines; l++) {
      let last = -Infinity;
      for (let i = 0; i < len; i++) {
        if (src[l * next + i * step]) last = i;
        if (i - last <= r) out[l * next + i * step] = 1;
      }
      last = Infinity;
      for (let i = len - 1; i >= 0; i--) {
        if (src[l * next + i * step]) last = i;
        if (last - i <= r) out[l * next + i * step] = 1;
      }
    }
    return out;
  };
  return pass(pass(mask, 1, w, h, w), w, h, w, 1);
}

// 평균을 내어 줄입니다. 지울 곳은 색 평균에서 빼서 사람 색이 번지지 않게 합니다.
function shrink(img, w, h) {
  const big = img.w / w,
    tall = img.h / h;
  const rgb = new Float32Array(w * h * 3),
    hole = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(Math.floor((x + 1) * big), Math.floor(x * big) + 1),
        y1 = Math.max(Math.floor((y + 1) * tall), Math.floor(y * tall) + 1);
      let n = 0,
        r = 0,
        g = 0,
        b = 0;
      const o = y * w + x;
      for (let v = Math.floor(y * tall); v < y1; v++)
        for (let u = Math.floor(x * big); u < x1; u++) {
          const i = v * img.w + u;
          if (img.hole[i]) {
            hole[o] = 1;
            continue;
          }
          n++;
          r += img.rgb[i * 3];
          g += img.rgb[i * 3 + 1];
          b += img.rgb[i * 3 + 2];
        }
      if (n) {
        rgb[o * 3] = r / n;
        rgb[o * 3 + 1] = g / n;
        rgb[o * 3 + 2] = b / n;
      }
    }
  return { w, h, rgb, hole };
}

// 가장 작은 단계의 첫 값: 바깥쪽부터 안으로 이웃 평균을 채웁니다.
function flood({ w, h, rgb, hole }) {
  const left = Uint8Array.from(hole);
  for (;;) {
    const ring = [];
    for (let i = 0; i < w * h; i++) {
      if (!left[i]) continue;
      const x = i % w,
        sum = [0, 0, 0];
      let n = 0;
      for (const [j, ok] of [
        [i - 1, x > 0],
        [i + 1, x < w - 1],
        [i - w, i >= w],
        [i + w, i < w * (h - 1)],
      ])
        if (ok && !left[j]) {
          n++;
          for (let c = 0; c < 3; c++) sum[c] += rgb[j * 3 + c];
        }
      if (n) ring.push([i, sum.map((s) => s / n)]);
    }
    if (!ring.length) return;
    for (const [i, s] of ring) {
      rgb.set(s, i * 3);
      left[i] = 0;
    }
  }
}

function solve(im, field, rand, rounds) {
  const { w, h, rgb, hole } = im;
  // 조각 전체가 지울 곳 밖에 있는 자리만 가져올 수 있습니다.
  const inside = (x, y) => x >= R && y >= R && x < w - R && y < h - R;
  const near = grow(hole, w, h, R),
    usable = [];
  for (let y = R; y < h - R; y++)
    for (let x = R; x < w - R; x++)
      if (!near[y * w + x]) usable.push(y * w + x);
  if (!usable.length) return null;
  const ok = new Uint8Array(w * h);
  for (const i of usable) ok[i] = 1;
  const todo = [];
  for (let i = 0; i < w * h; i++) if (near[i]) todo.push(i);
  const src = new Int32Array(w * h).fill(-1),
    cost = new Float32Array(w * h).fill(Infinity);
  const diff = (a, b, limit) => {
    const ax = a % w,
      ay = (a / w) | 0;
    let sum = 0,
      n = 0;
    for (let dy = -R; dy <= R; dy++) {
      if (ay + dy < 0 || ay + dy >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        if (ax + dx < 0 || ax + dx >= w) continue;
        const i = (a + dy * w + dx) * 3,
          j = (b + dy * w + dx) * 3;
        // 원래 사진이 남아 있는 쪽을 더 믿습니다.
        const k = hole[a + dy * w + dx] ? 1 : 4;
        const r = rgb[i] - rgb[j],
          g = rgb[i + 1] - rgb[j + 1],
          l = rgb[i + 2] - rgb[j + 2];
        sum += k * (r * r + g * g + l * l);
        n += k;
      }
      if (sum > limit * 196) return Infinity;
    }
    return sum / n;
  };
  const attempt = (i, x, y) => {
    if (!inside(x, y) || !ok[y * w + x]) return;
    const j = y * w + x;
    if (j === src[i]) return;
    const d = diff(i, j, cost[i]);
    if (d < cost[i]) {
      cost[i] = d;
      src[i] = j;
    }
  };
  for (const i of todo) {
    const j = field?.(i % w, (i / w) | 0);
    if (j) attempt(i, j[0], j[1]);
    for (let t = 0; src[i] < 0 && t < 20; t++) {
      const k = usable[(rand() * usable.length) | 0];
      attempt(i, k % w, (k / w) | 0);
    }
  }
  const reach = Math.max(w, h);
  for (let round = 0; round < rounds; round++) {
    if (round)
      for (const i of todo)
        if (src[i] >= 0) cost[i] = diff(i, src[i], Infinity);
    for (let pass = 0; pass < 2; pass++) {
      const s = pass ? -1 : 1;
      for (let t = 0; t < todo.length; t++) {
        const i = todo[pass ? todo.length - 1 - t : t],
          x = i % w;
        for (const [j, dx, dy] of [
          [i - s, s, 0],
          [i - s * w, 0, s],
        ])
          if (j >= 0 && j < w * h && src[j] >= 0 && (dy || x - s === j % w))
            attempt(i, (src[j] % w) + dx, ((src[j] / w) | 0) + dy);
        for (let r = reach; r >= 1; r /= 2) {
          const b = src[i] < 0 ? i : src[i];
          attempt(
            i,
            Math.round((b % w) + (rand() * 2 - 1) * r),
            Math.round(((b / w) | 0) + (rand() * 2 - 1) * r),
          );
        }
      }
    }
    // 겹친 조각들이 가리키는 색을 모아 지운 곳을 다시 칠합니다.
    const next = new Map();
    for (const i of todo) {
      if (!hole[i]) continue;
      const x = i % w,
        y = (i / w) | 0;
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const u = x + dx,
            v = y + dy;
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const c = v * w + u;
          if (src[c] < 0) continue;
          const j = (src[c] - dy * w - dx) * 3,
            k = 1 / (30 + cost[c]) ** 2;
          r += rgb[j] * k;
          g += rgb[j + 1] * k;
          b += rgb[j + 2] * k;
          n += k;
        }
      if (n) next.set(i, [r / n, g / n, b / n]);
    }
    for (const [i, c] of next) rgb.set(c, i * 3);
  }
  return src;
}

const rest = () => new Promise((done) => setTimeout(done));

/**
 * RGBA 픽셀에서 hole이 1인 곳을 채운 새 픽셀을 돌려줍니다.
 */
export async function fill(data, w, h, hole) {
  const out = Uint8ClampedArray.from(data);
  if (!hole.some(Boolean)) return out;
  const rgb = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++)
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * 4 + c];
  const full = { w, h, rgb, hole };
  const top = Math.min(1, WORK / Math.max(w, h));
  const sizes = [];
  for (let s = top; ; s /= 2) {
    const size = [Math.round(w * s), Math.round(h * s)];
    if (sizes.length && Math.min(...size) < 24) break;
    sizes.unshift(size);
  }
  const rand = random(7);
  let last, src;
  for (const [level, [a, b]] of sizes.entries()) {
    const im = shrink(full, a, b);
    const old = last,
      from = src;
    const at = (x, y) => {
      const u = Math.min(old.w - 1, Math.floor((x * old.w) / a)),
        v = Math.min(old.h - 1, Math.floor((y * old.h) / b));
      return v * old.w + u;
    };
    if (old)
      for (let i = 0; i < a * b; i++)
        if (im.hole[i]) {
          const j = at(i % a, (i / a) | 0);
          for (let c = 0; c < 3; c++) im.rgb[i * 3 + c] = old.rgb[j * 3 + c];
        }
    if (!old) flood(im);
    const field =
      from &&
      ((x, y) => {
        const i = at(x, y),
          j = from[i];
        if (j < 0) return null;
        return [
          x + Math.round((((j % old.w) - (i % old.w)) * a) / old.w),
          y + Math.round(((((j / old.w) | 0) - ((i / old.w) | 0)) * b) / old.h),
        ];
      });
    src = solve(im, field, rand, level === sizes.length - 1 ? 3 : 6);
    last = im;
    if (!src) break;
    await rest();
  }
  // 찾은 자리의 원본 픽셀을 그대로 가져와 눈의 결을 살립니다.
  const sx = w / last.w,
    sy = h / last.h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!hole[i]) continue;
      const fx = Math.max(0, Math.min(last.w - 1, (x + 0.5) / sx - 0.5)),
        fy = Math.max(0, Math.min(last.h - 1, (y + 0.5) / sy - 0.5));
      const sum = [0, 0, 0];
      let n = 0;
      for (const u of new Set([Math.floor(fx), Math.ceil(fx)]))
        for (const v of new Set([Math.floor(fy), Math.ceil(fy)])) {
          const k = (1 - Math.abs(fx - u)) * (1 - Math.abs(fy - v)),
            c = v * last.w + u;
          if (!k || !src || src[c] < 0) continue;
          const px = x + Math.round(((src[c] % last.w) - u) * sx),
            py = y + Math.round((((src[c] / last.w) | 0) - v) * sy);
          if (px < 0 || py < 0 || px >= w || py >= h || hole[py * w + px])
            continue;
          for (let t = 0; t < 3; t++) sum[t] += rgb[(py * w + px) * 3 + t] * k;
          n += k;
        }
      const j = Math.round(fy) * last.w + Math.round(fx);
      for (let t = 0; t < 3; t++)
        out[i * 4 + t] = n ? sum[t] / n : last.rgb[j * 3 + t];
    }
  return out;
}
