// LaMa(https://github.com/advimman/lama, Apache-2.0) 모델로 지운 자리를 그려 넣기 위한 앞뒤 계산입니다.
// 모델 실행 함수 run만 밖에서 받아, 화면 없이도 시험할 수 있습니다.

// 푸리에 변환을 행렬 곱으로 바꿔 둔 모델이라, 크기에 맞는 행렬을 함께 넣습니다.
export function waves(n) {
  const half = n / 2 + 1,
    k = 1 / Math.sqrt(n);
  const table = (rows, cols, at) => {
    const data = new Float32Array(rows * cols);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) data[y * cols + x] = at(y, x) * k;
    return { data, dims: [rows, cols] };
  };
  const angle = (a, b) => (2 * Math.PI * ((a * b) % n)) / n;
  const twice = (f) => (f === 0 || f === n / 2 ? 1 : 2);
  const { cos, sin } = Math;
  return {
    ch: table(n, n, (y, x) => cos(angle(y, x))),
    sh: table(n, n, (y, x) => sin(angle(y, x))),
    cw: table(n, half, (y, x) => cos(angle(y, x))),
    sw: table(n, half, (y, x) => sin(angle(y, x))),
    cwi: table(half, n, (y, x) => twice(y) * cos(angle(y, x))),
    swi: table(half, n, (y, x) => twice(y) * sin(angle(y, x))),
  };
}

/** 지울 곳을 둘러싼 네모들. 서로 가까우면 한 번에 그리도록 합칩니다. */
export function areas(hole, w, h) {
  const seen = new Uint8Array(w * h),
    boxes = [];
  for (let s = 0; s < w * h; s++) {
    if (!hole[s] || seen[s]) continue;
    const box = [w, h, 0, 0],
      stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop(),
        x = i % w,
        y = (i - x) / w;
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
      for (const [j, ok] of [
        [i - 1, x > 0],
        [i + 1, x < w - 1],
        [i - w, y > 0],
        [i + w, y < h - 1],
      ])
        if (ok && hole[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
    }
    boxes.push(box);
  }
  const around = ([x0, y0, x1, y1]) => {
    const side = Math.max(128, 1.6 * Math.max(x1 - x0 + 1, y1 - y0 + 1));
    const fit = (a, b, full) => {
      const size = Math.min(full, Math.round(side));
      const from = Math.round((a + b + 1 - size) / 2);
      return [Math.max(0, Math.min(full - size, from)), size];
    };
    const [x, wide] = fit(x0, x1, w),
      [y, tall] = fit(y0, y1, h);
    return { x, y, wide, tall };
  };
  for (let again = true; again;) {
    again = false;
    for (let a = 0; a < boxes.length && !again; a++)
      for (let b = a + 1; b < boxes.length && !again; b++) {
        const p = around(boxes[a]),
          q = around(boxes[b]);
        if (
          p.x < q.x + q.wide &&
          q.x < p.x + p.wide &&
          p.y < q.y + q.tall &&
          q.y < p.y + p.tall
        ) {
          const [m, n] = [boxes[a], boxes[b]];
          boxes[a] = [
            Math.min(m[0], n[0]),
            Math.min(m[1], n[1]),
            Math.max(m[2], n[2]),
            Math.max(m[3], n[3]),
          ];
          boxes.splice(b, 1);
          again = true;
        }
      }
  }
  return boxes.map(around);
}

// 네모 안을 size×size 입력으로 줄입니다. 모자란 쪽은 거울처럼 비춰 채웁니다.
function input(rgba, hole, w, area, size) {
  const k = Math.min(1, size / Math.max(area.wide, area.tall));
  const wide = Math.max(1, Math.min(size, Math.round(area.wide * k))),
    tall = Math.max(1, Math.min(size, Math.round(area.tall * k)));
  const image = new Float32Array(3 * size * size),
    mask = new Float32Array(size * size);
  const mirror = (i, n) => {
    if (n === 1) return 0;
    const t = i % (2 * n - 2);
    return t < n ? t : 2 * n - 2 - t;
  };
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++) {
      const u0 = Math.floor((x * area.wide) / wide),
        v0 = Math.floor((y * area.tall) / tall),
        u1 = Math.max(u0 + 1, Math.floor(((x + 1) * area.wide) / wide)),
        v1 = Math.max(v0 + 1, Math.floor(((y + 1) * area.tall) / tall));
      let r = 0,
        g = 0,
        b = 0,
        n = 0,
        cut = 0;
      for (let v = v0; v < v1; v++)
        for (let u = u0; u < u1; u++) {
          const i = (area.y + v) * w + area.x + u;
          if (hole[i]) {
            cut = 1;
            continue;
          }
          n++;
          r += rgba[i * 4];
          g += rgba[i * 4 + 1];
          b += rgba[i * 4 + 2];
        }
      const o = y * size + x;
      mask[o] = cut;
      if (n) {
        image[o] = r / n / 255;
        image[o + size * size] = g / n / 255;
        image[o + 2 * size * size] = b / n / 255;
      }
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (x < wide && y < tall) continue;
      const from = mirror(y, tall) * size + mirror(x, wide),
        o = y * size + x;
      mask[o] = mask[from];
      for (let c = 0; c < 3; c++)
        image[o + c * size * size] = image[from + c * size * size];
    }
  return { image, mask, wide, tall };
}

// 부드럽게 키울 때 쓰는 가중치(Catmull-Rom)
const cubic = (t) => [
  ((-t + 2) * t - 1) * t * 0.5,
  ((3 * t - 5) * t * t + 2) * 0.5,
  ((-3 * t + 4) * t + 1) * t * 0.5,
  (t - 1) * t * t * 0.5,
];

/**
 * hole이 1인 곳을 그려 넣은 새 픽셀을 돌려줍니다.
 * run({ image, mask, size })는 size×size 그림(RGB, 0~1)을 돌려주는 모델입니다.
 */
export async function repaint(rgba, w, h, hole, run, most = 512) {
  const out = Uint8ClampedArray.from(rgba);
  for (const area of areas(hole, w, h)) {
    const size = Math.max(
      128,
      Math.min(most, Math.ceil(Math.max(area.wide, area.tall) / 16) * 16),
    );
    const { image, mask, wide, tall } = input(rgba, hole, w, area, size);
    const drawn = await run({ image, mask, size });
    for (let y = 0; y < area.tall; y++)
      for (let x = 0; x < area.wide; x++) {
        const i = (area.y + y) * w + area.x + x;
        if (!hole[i]) continue;
        const fx = ((x + 0.5) * wide) / area.wide - 0.5,
          fy = ((y + 0.5) * tall) / area.tall - 0.5;
        const u = Math.floor(fx),
          v = Math.floor(fy),
          a = cubic(fx - u),
          b = cubic(fy - v);
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let q = 0; q < 4; q++)
            for (let p = 0; p < 4; p++) {
              const sx = Math.max(0, Math.min(wide - 1, u + p - 1)),
                sy = Math.max(0, Math.min(tall - 1, v + q - 1));
              sum += a[p] * b[q] * drawn[c * size * size + sy * size + sx];
            }
          out[i * 4 + c] = sum * 255;
        }
      }
  }
  return out;
}
