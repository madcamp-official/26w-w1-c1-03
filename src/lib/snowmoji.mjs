/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */
/* 눈사람 이모티콘 조합기: 사진에서 읽은 특징(JSON) -> SVG 문자열. 외부 라이브러리 없음, 브라우저와 Node 둘 다 동작.
   왼쪽/오른쪽은 모두 "사진을 보는 사람 기준"입니다. */
const COLORS = {
  black: "#45464f",
  gray: "#a5a8b1",
  white: "#ffffff",
  red: "#d8453e",
  pink: "#f0a0ac",
  orange: "#f2803d",
  yellow: "#f5c542",
  green: "#5f9e57",
  blue: "#5b9bd5",
  navy: "#3b5488",
  purple: "#8f74bd",
  brown: "#96694a",
};
const C = Object.keys(COLORS);
export const OPTIONS = {
  body: ["round", "tall", "wide"],
  mood: ["calm", "smile", "smug", "laugh", "blank", "sulk", "shock"],
  eyes: ["dot", "coal", "button"],
  mouth: ["line", "coal", "none"],
  nose: ["carrot", "coal", "stick", "none"],
  noseDirection: ["left", "right"],
  hat: ["none", "top_hat", "beanie", "santa", "bucket", "straw", "earmuffs"],
  hatColor: C,
  hatDecoration: ["none", "holly", "flower", "ribbon"],
  scarf: ["none", "short", "long"],
  scarfColor: C,
  scarfPattern: ["solid", "stripe"],
  scarfFringe: [true, false],
  scarfSide: ["left", "right"],
  leftArm: ["none", "up", "out", "down"],
  rightArm: ["none", "up", "out", "down"],
  buttons: [0, 1, 2, 3],
  buttonColor: C,
  accessory: ["none", "pipe", "glasses", "sunglasses"],
  accessoryColor: C,
  accessorySide: ["left", "right"],
};
export const DEFAULTS = {
  body: "round",
  mood: "calm",
  eyes: "dot",
  mouth: "line",
  nose: "carrot",
  noseDirection: "right",
  hat: "none",
  hatColor: "black",
  hatDecoration: "none",
  scarf: "none",
  scarfColor: "red",
  scarfPattern: "solid",
  scarfFringe: false,
  scarfSide: "right",
  leftArm: "out",
  rightArm: "out",
  buttons: 0,
  buttonColor: "black",
  accessory: "none",
  accessoryColor: "brown",
  accessorySide: "right",
};
export const CAPTIONS = {
  calm: "(안녕)",
  smile: "(흐뭇)",
  smug: "(으쓱)",
  laugh: "(신남!)",
  blank: "(멍...)",
  sulk: "(삐짐)",
  shock: "(헉)",
};

/** Gemini generationConfig.responseSchema 에 그대로 넣는 스키마 */
export const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    isSnowman: { type: "BOOLEAN" },
    ...Object.fromEntries(
      Object.entries(OPTIONS).map(([k, v]) => [
        k,
        typeof v[0] === "string"
          ? { type: "STRING", enum: v }
          : typeof v[0] === "number"
            ? { type: "INTEGER" }
            : { type: "BOOLEAN" },
      ]),
    ),
  },
  required: ["isSnowman", ...Object.keys(OPTIONS)],
};
export const PROMPT = `이 사진의 눈사람을 보고 특징을 JSON으로만 답하세요.
- 눈사람이 없으면 isSnowman을 false로 하고 나머지는 기본값으로 채우세요.
- left/right는 사진을 보는 사람 기준입니다.
- 사진에 보이는 것만 적으세요. 안 보이거나 확실하지 않으면 none, buttons는 0입니다.
- mood: calm 담담함, smile 웃는 입, smug 여유로운 미소(파이프를 물었거나 한쪽 입꼬리만 올라감), laugh 입을 벌리고 웃음, blank 일자 입, sulk 처진 입, shock 동그란 입.
- eyes와 mouth의 coal은 돌이나 숯 조각으로 만든 것입니다.
- scarf의 long은 끝이 몸통 아래까지 늘어진 것이고, scarfSide는 늘어진 쪽입니다.
- 팔: up 위로 든 것, out 옆으로 뻗은 것, down 아래로 내린 것.
- 색은 목록에서 가장 가까운 것을 고르세요.
- buttons는 몸통에 보이는 단추나 돌의 개수이고, 3개보다 많으면 3입니다.`;

/** AI 답이 목록을 벗어나도 그림이 깨지지 않게 기본값으로 되돌림 */
export function normalize(f = {}) {
  const o = {};
  for (const k in OPTIONS) {
    let v = f?.[k];
    if (k === "buttons" && v != null && Number.isFinite(+v))
      v = Math.max(0, Math.min(3, Math.round(+v)));
    o[k] = OPTIONS[k].includes(v) ? v : DEFAULTS[k];
  }
  return o;
}

const K = "#1b1a1c",
  SH = "#b9bcc4",
  W = 10.5,
  TAU = Math.PI * 2;
const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function spline(P, closed, n = 9) {
  const N = P.length,
    out = [],
    g = (i) => (closed ? P[(i + N) % N] : P[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
        ),
      );
    }
  }
  if (!closed) out.push(P[N - 1]);
  return out;
}
const D = (p, c) =>
  "M" +
  p.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") +
  (c ? "Z" : "");

class Pen {
  constructor(seed, uid) {
    this.r = rng(seed);
    this.o = [];
    this.uid = uid;
    this.n = 0;
  }
  raw(s) {
    this.o.push(s);
  }
  wob(p, amp) {
    if (!amp) return p;
    const L = [0];
    for (let i = 1; i < p.length; i++)
      L.push(
        L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]),
      );
    const T = L.at(-1) || 1,
      w = [
        [Math.max(1, Math.round(T / 85)), 1],
        [Math.max(1, Math.round(T / 38)), 0.45],
      ].map(([f, a]) => [f, a, this.r() * TAU, this.r() * TAU]);
    return p.map(([x, y], i) => {
      for (const [f, a, u, v] of w) {
        x += amp * a * Math.sin((TAU * f * L[i]) / T + u);
        y += amp * a * Math.cos((TAU * f * L[i]) / T + v);
      }
      return [x, y];
    });
  }
  ink(p, w = W, c = false, col = K) {
    for (const [a, k] of [
      [0, 0.86],
      [w * 0.11, 0.72],
    ])
      this.raw(
        `<path d="${D(this.wob(p, a), c)}" fill="none" stroke="${col}" stroke-width="${(w * k).toFixed(1)}"/>`,
      );
  }
  line(P, w = W, amp = 1, col = K) {
    this.ink(this.wob(spline(P), amp), w, false, col);
  }
  fill(p, col, dx = 0, dy = 0) {
    this.raw(
      `<path d="${D(p, true)}" fill="${col}" transform="translate(${dx} ${dy})"/>`,
    );
  }
  // detail: 모양 안쪽으로 잘라낸 무늬
  shape(P, col, w = 9, amp = 0.8, detail) {
    const p = this.wob(spline(P, true), amp);
    if (col) this.fill(p, col);
    if (detail) this.clip(p, detail);
    this.ink(p, w, true);
    return p;
  }
  clip(p, fn) {
    const id = `${this.uid}-${this.n++}`;
    this.raw(
      `<clipPath id="${id}"><path d="${D(p, true)}"/></clipPath><g clip-path="url(#${id})">`,
    );
    fn();
    this.raw("</g>");
  }
  blob(x, y, r, ry = r, j = 0.05) {
    return spline(
      Array.from({ length: 7 }, (_, a) => {
        const k = 1 + (this.r() - 0.5) * 2 * j;
        return [
          x + r * k * Math.cos((a / 7) * TAU),
          y + ry * k * Math.sin((a / 7) * TAU),
        ];
      }),
      true,
    );
  }
  dot(x, y, r, ry) {
    this.fill(this.blob(x, y, r, ry), K);
  }
  coal(x, y, r) {
    this.fill(this.blob(x, y, r, r * 0.92, 0.16), K);
    this.line(
      [
        [x - r * 0.42, y - r * 0.3],
        [x - r * 0.05, y - r * 0.5],
      ],
      3,
      0,
      "#8b8d97",
    );
  }
  ring(x, y, r, ry = r, col = "#fff", w = 7) {
    this.shape(
      Array.from({ length: 8 }, (_, a) => [
        x + r * Math.cos((a / 8) * TAU),
        y + ry * Math.sin((a / 8) * TAU),
      ]),
      col,
      w,
      0.5,
    );
  }
  group(t, fn) {
    this.raw(`<g transform="${t}">`);
    fn();
    this.raw("</g>");
  }
}

const tint = (c) =>
  c === "black"
    ? "#70727d"
    : c === "white"
      ? "#d9dce3"
      : "rgba(255,255,255,.55)";

function layout(f) {
  const s = {
    round: { hw: 90, hh: 80, bw: 116 },
    tall: { hw: 82, hh: 80, bw: 102 },
    wide: { hw: 99, hh: 76, bw: 132 },
  }[f.body];
  const top = {
      none: 96,
      earmuffs: 88,
      beanie: 112,
      santa: 118,
      bucket: 122,
      straw: 104,
      top_hat: 118,
    }[f.hat],
    bot = 380;
  const hy = top + s.hh,
    neck = hy + s.hh * 0.72;
  return { ...s, cx: 200, top, bot, hy, neck };
}
function torso(p, g, wrapped) {
  const { cx, hw, hh, bw, top, hy, neck: n, bot } = g,
    m = (n + bot) / 2;
  const H = [
    [cx - hw * 0.62, n + 5],
    [cx - hw * 0.93, hy + hh * 0.38],
    [cx - hw, hy - hh * 0.15],
    [cx - hw * 0.66, hy - hh * 0.8],
    [cx, top],
    [cx + hw * 0.68, hy - hh * 0.76],
    [cx + hw, hy - hh * 0.1],
    [cx + hw * 0.9, hy + hh * 0.4],
    [cx + hw * 0.68, n + 2],
  ];
  const B = [
    [cx + hw * 0.66, n + (wrapped ? 12 : -3)],
    [cx + bw * 0.88, n + (m - n) * 0.45],
    [cx + bw, m + 14],
    [cx + bw * 0.86, bot - 16],
    [cx + bw * 0.4, bot],
    [cx - bw * 0.35, bot + 2],
    [cx - bw * 0.85, bot - 13],
    [cx - bw * 1.02, m + 10],
    [cx - bw * 0.86, n + (m - n) * 0.4],
    [cx - hw * 0.74, n - 1],
  ];
  const h = p.wob(spline(H), 1.5),
    b = p.wob(spline(B), 1.7),
    all = [...h, ...b];
  p.fill(all, "#fff");
  p.fill(all, SH, -7, 7);
  p.clip(all, () => p.fill(all, "#fff", 15, -7));
  p.ink(h);
  p.ink(b);
}
function arm(p, g, side, pose) {
  if (pose === "none") return;
  const d = side === "left" ? -1 : 1,
    x = (q) => g.cx + d * q,
    y = g.neck + 44,
    b = g.bw;
  const [path, twigs] = {
    up: [
      [
        [b * 0.78, y],
        [b + 22, y - 34],
        [b + 44, y - 96],
      ],
      [
        [14, -20],
        [-6, -26],
        [-20, -10],
      ],
    ],
    out: [
      [
        [b * 0.8, y + 6],
        [b + 22, y - 8],
        [b + 48, y - 26],
        [b + 74, y - 50],
      ],
      [
        [18, -4],
        [10, -22],
        [-10, -22],
      ],
    ],
    down: [
      [
        [b * 0.84, y + 14],
        [b + 24, y + 32],
        [b + 48, y + 72],
      ],
      [
        [16, 8],
        [2, 20],
        [-13, 10],
      ],
    ],
  }[pose];
  p.line(
    path.map(([a, c]) => [x(a), c]),
    10,
  );
  const [ex, ey] = path.at(-1);
  for (const [a, c] of twigs)
    p.line(
      [
        [x(ex), ey],
        [x(ex + a), ey + c],
      ],
      7.5,
      0.4,
    );
  if (pose === "out")
    p.line(
      [
        [x(b + 40), y - 20],
        [x(b + 56), y - 12],
      ],
      6.5,
      0.3,
    );
}
function scarf(p, g, f) {
  if (f.scarf === "none") return;
  const { cx, hw, bot } = g,
    n = g.neck + 5,
    col = COLORS[f.scarfColor],
    t = tint(f.scarfColor),
    d = f.scarfSide === "left" ? -1 : 1,
    x = (q) => cx + d * q;
  const stripeCol = f.scarfColor === "white" ? "#d8453e" : "#fff";
  const len = f.scarf === "long" ? bot - n - 34 : 74,
    x0 = hw * 0.34,
    y0 = n + 20,
    lean = f.scarf === "long" ? 24 : 12;
  const at = (u, v) => [
    x(x0 + lean * v + u * (40 + 8 * v)),
    y0 + len * v + (u - 0.5) * -6,
  ];
  const ends = [at(0, 1), at(1, 1)];
  if (f.scarfFringe)
    for (let i = 0; i < 5; i++) {
      const a = at(0.06 + 0.22 * i, 1);
      p.line([a, [a[0] + d * (i - 1.5) * 1.5, a[1] + 17]], 7, 0.3);
    }
  p.shape(
    [
      at(0, -0.05),
      at(0, 0.35),
      at(-0.04, 0.7),
      ...ends,
      at(1.05, 0.7),
      at(1, 0.35),
      at(1, -0.05),
    ],
    col,
    9,
    0.9,
    () => {
      if (f.scarfPattern === "stripe")
        for (let v = 0.28; v < 1; v += f.scarf === "long" ? 0.24 : 0.4)
          p.ink([at(-0.3, v), at(1.3, v)], 13, false, stripeCol);
      else {
        p.ink(
          spline([at(0.34, 0.3), at(0.3, 0.55), at(0.34, 0.84)]),
          4,
          false,
          t,
        );
        p.ink(spline([at(0.68, 0.42), at(0.7, 0.68)]), 4, false, t);
      }
    },
  );
  const L = hw * 0.92;
  p.shape(
    [
      [x(-L), n - 12],
      [x(-hw * 0.45), n + 2],
      [x(0), n + 7],
      [x(hw * 0.45), n + 2],
      [x(L), n - 12],
      [x(L * 1.05), n + 8],
      [x(hw * 0.6), n + 28],
      [x(0), n + 36],
      [x(-hw * 0.6), n + 28],
      [x(-L * 1.05), n + 8],
    ],
    col,
    W,
    0.9,
    () => {
      if (f.scarfPattern === "stripe")
        for (const q of [-0.72, -0.36, 0, 0.36, 0.72])
          p.ink(
            [
              [x(hw * q), n - 16],
              [x(hw * q * 1.08), n + 44],
            ],
            12,
            false,
            stripeCol,
          );
      else {
        p.ink(
          spline([
            [x(-hw * 0.66), n + 9],
            [x(-hw * 0.3), n + 18],
            [x(hw * 0.06), n + 21],
          ]),
          4,
          false,
          t,
        );
        p.ink(
          spline([
            [x(hw * 0.3), n + 16],
            [x(hw * 0.66), n + 7],
          ]),
          4,
          false,
          t,
        );
      }
    },
  );
}
function face(p, g, f) {
  const { cx, hy } = g,
    m = f.mood,
    ey = hy - 8,
    ex = [cx - 38, cx + 38],
    my = hy + 27,
    smile = f.nose === "none" ? -8 : 0;
  // 눈
  ex.forEach((x, i) => {
    const s = i ? 1 : -1;
    if (f.accessory === "sunglasses") return;
    if (m === "laugh")
      p.line(
        [
          [x - 16, ey + 8],
          [x, ey - 9],
          [x + 16, ey + 7],
        ],
        9,
        0.5,
      );
    else if (m === "shock") {
      p.ring(x, ey, 18, 21);
      f.eyes === "coal" ? p.coal(x, ey + 2, 8) : p.dot(x, ey + 2, 5);
    } else {
      if (f.eyes === "coal") p.coal(x, ey, 11);
      else if (f.eyes === "button") {
        p.ring(x, ey, 11, 11, "#6a6c77", 6);
        p.dot(x - 3, ey, 1.8);
        p.dot(x + 3, ey, 1.8);
      } else p.dot(x, ey, 7.5);
      if (m === "blank")
        p.line(
          [
            [x - 16, ey - 10],
            [x + 16, ey - 10],
          ],
          9,
          0.4,
        );
    }
    const by = ey - (f.eyes === "dot" ? 22 : 25);
    if (m === "sulk")
      p.line(
        [
          [x + s * 17, by - 5],
          [x - s * 15, by + 10],
        ],
        9.5,
        0.4,
      );
    if (m === "shock")
      p.line(
        [
          [x - 14, ey - 34 - (s < 0 ? -3 : 0)],
          [x, ey - 39],
          [x + 14, ey - 34 - (s > 0 ? -3 : 0)],
        ],
        7,
        0.4,
      );
    // 으쓱: 한쪽 눈썹만 올리고 반대쪽은 눈꺼풀을 내림
    if (m === "smug")
      i
        ? p.line(
            [
              [x - 16, by - 2],
              [x, by - 10],
              [x + 16, by - 3],
            ],
            8,
            0.4,
          )
        : p.line(
            [
              [x - 17, ey - 9],
              [x, ey - 10],
              [x + 16, ey - 7],
            ],
            9,
            0.4,
          );
    if (m === "smile")
      p.line(
        [
          [x - 10, by],
          [x, by - 4],
          [x + 10, by],
        ],
        6.5,
        0.3,
      );
  });
  if (f.accessory === "glasses" || f.accessory === "sunglasses") {
    const dark = f.accessory === "sunglasses",
      c = COLORS[f.accessoryColor];
    ex.forEach((x) => {
      if (dark) {
        p.shape(
          [
            [x - 28, ey - 15],
            [x, ey - 18],
            [x + 28, ey - 15],
            [x + 25, ey + 10],
            [x + 2, ey + 20],
            [x - 24, ey + 11],
          ],
          c,
          9,
          0.5,
        );
        p.line(
          [
            [x - 12, ey - 3],
            [x - 3, ey - 9],
          ],
          4,
          0,
          "#c9ccd6",
        );
      } else
        p.shape(
          Array.from({ length: 8 }, (_, a) => [
            x + 27 * Math.cos((a / 8) * TAU),
            ey + 25 * Math.sin((a / 8) * TAU),
          ]),
          null,
          7.5,
          0.5,
        );
    });
    p.line(
      [
        [cx - 11, ey - 3],
        [cx, ey - 8],
        [cx + 11, ey - 3],
      ],
      7.5,
      0.2,
    );
  }
  if (["smile", "laugh", "smug"].includes(m))
    for (const x of [cx - 66, cx + 66])
      for (const q of [-8, 0, 8])
        p.line(
          [
            [x + q + 4, hy + 10],
            [x + q - 4, hy + 21],
          ],
          5,
          0.3,
          "#ee8f8f",
        );
  // 입
  const d = f.accessorySide === "left" ? -1 : 1;
  const arcs = {
    calm: [
      [-26, 2],
      [-13, 8],
      [0, 5],
      [13, 8],
      [26, 1],
    ],
    smile: [
      [-32, -4],
      [-17, 9],
      [0, 14],
      [17, 9],
      [32, -4],
    ],
    smug: [
      [-26, 3],
      [-10, 10],
      [8, 9],
      [24, 2],
      [35, -10],
    ],
    blank: [
      [-24, 4],
      [0, 5],
      [24, 4],
    ],
    sulk: [
      [-24, 14],
      [-12, 3],
      [0, 0],
      [12, 3],
      [24, 13],
    ],
  };
  const Y = my + 4 + smile;
  if (f.mouth !== "none") {
    if (m === "laugh") {
      const q = p.shape(
        [
          [cx - 34, Y - 8],
          [cx, Y - 3],
          [cx + 34, Y - 9],
          [cx + 25, Y + 16],
          [cx, Y + 27],
          [cx - 25, Y + 17],
        ],
        "#7a2f35",
        8,
        0.5,
        () => p.fill(p.blob(cx, Y + 25, 20, 10), "#f08a86"),
      );
    } else if (m === "shock")
      p.shape(
        [
          [cx, Y - 7],
          [cx + 12, Y + 2],
          [cx + 11, Y + 18],
          [cx, Y + 25],
          [cx - 12, Y + 18],
          [cx - 13, Y + 2],
        ],
        "#7a2f35",
        8,
        0.4,
      );
    else {
      const q = spline(
        arcs[m].map(([a, b]) => [cx + (m === "smug" ? d : 1) * a, Y + b]),
      );
      if (f.mouth === "coal")
        for (let i = 0; i < 5; i++) {
          const [x, y] = q[Math.round((i * (q.length - 1)) / 4)];
          p.coal(x, y + (m === "blank" ? 2 : 0), 6.2);
        }
      else p.ink(p.wob(q, 0.5), 8.5);
    }
  }
  // 코
  const nd = f.noseDirection === "left" ? -1 : 1,
    nx = cx - nd * 3,
    ny = hy + 9,
    a = (x, y) => [nx + nd * x, ny + y];
  if (f.nose === "carrot")
    p.shape(
      [a(-9, -9), a(13, -4), a(31, 4), a(12, 8), a(-8, 9)],
      "#f2703d",
      7,
      0.3,
    );
  if (f.nose === "stick") p.line([a(-4, 0), a(28, 3)], 9, 0.5, "#96694a");
  if (f.nose === "coal") p.coal(cx, ny, 9);
  // 파이프: 입꼬리에 물림
  if (f.accessory === "pipe") {
    const x = (v) => cx + d * v,
      y = Y;
    p.line(
      [
        [x(34), y - 1],
        [x(60), y + 8],
        [x(88), y + 5],
      ],
      8,
      0.3,
    );
    p.shape(
      [
        [x(82), y - 22],
        [x(113), y - 22],
        [x(112), y + 4],
        [x(102), y + 15],
        [x(89), y + 11],
        [x(83), y + 2],
      ],
      COLORS[f.accessoryColor],
      8,
      0.4,
    );
    p.line(
      [
        [x(102), y - 38],
        [x(96), y - 49],
        [x(107), y - 60],
        [x(101), y - 73],
      ],
      5.5,
      0.3,
      "#8b8f98",
    );
  }
}
function hat(p, g, f) {
  const { cx, top: t, hw } = g,
    c = COLORS[f.hatColor],
    hi = tint(f.hatColor);
  let deco = null;
  if (f.hat === "none") {
    // 모자가 없으면 우리 캐릭터의 표식인 귤
    p.group(`translate(${cx + 6} ${t - 8}) rotate(6)`, () => {
      const r = 24;
      p.shape(
        [
          [-r * 1.1, 0],
          [-r * 0.8, -r * 0.72],
          [0, -r * 0.86],
          [r * 0.8, -r * 0.72],
          [r * 1.1, 0],
          [r * 0.75, r * 0.72],
          [0, r * 0.85],
          [-r * 0.75, r * 0.72],
        ],
        "#f79a2e",
        9,
        0.8,
      );
      p.line(
        [
          [-r * 0.62, -r * 0.1],
          [-r * 0.4, -r * 0.42],
        ],
        5,
        0,
        "#ffd08a",
      );
      p.shape(
        [
          [1, -r * 0.8],
          [r * 0.5, -r * 1.5],
          [r * 1.35, -r * 1.45],
          [r * 0.85, -r * 0.85],
        ],
        "#5f9e57",
        7,
        0.4,
      );
    });
    if (f.hatDecoration !== "none") deco = [cx - 50, t + 16];
  }
  if (f.hat === "top_hat")
    p.group(`translate(0 -10) rotate(4 ${cx} ${t})`, () => {
      p.shape(
        [
          [cx - 52, t + 14],
          [cx - 55, t - 28],
          [cx - 60, t - 72],
          [cx - 30, t - 79],
          [cx + 30, t - 79],
          [cx + 60, t - 73],
          [cx + 55, t - 28],
          [cx + 52, t + 14],
        ],
        c,
        W,
        1,
        () => {
          p.ink(
            spline([
              [cx - 64, t - 10],
              [cx, t - 3],
              [cx + 64, t - 10],
            ]),
            19,
            false,
            f.hatColor === "black" ? "#5d5f6a" : K,
          );
          p.ink(
            [
              [cx - 40, t - 60],
              [cx - 38, t - 36],
            ],
            6,
            false,
            hi,
          );
        },
      );
      p.shape(
        [
          [cx - 92, t + 4],
          [cx - 50, t + 10],
          [cx, t + 12],
          [cx + 50, t + 10],
          [cx + 92, t + 2],
          [cx + 90, t + 17],
          [cx + 48, t + 30],
          [cx, t + 33],
          [cx - 48, t + 30],
          [cx - 90, t + 19],
        ],
        c,
        W,
        0.9,
      );
      p.ink(
        spline([
          [cx - 70, t + 17],
          [cx - 40, t + 22],
        ]),
        5,
        false,
        hi,
      );
      f.hatDecoration !== "none" &&
        decorate(p, f.hatDecoration, cx - 36, t - 8);
    });
  const cuff = (y, col) =>
    p.shape(
      [
        [cx - hw * 0.84, y],
        [cx - hw * 0.4, y - 14],
        [cx, y - 17],
        [cx + hw * 0.4, y - 14],
        [cx + hw * 0.84, y],
        [cx + hw * 0.84, y + 22],
        [cx + hw * 0.4, y + 10],
        [cx, y + 7],
        [cx - hw * 0.4, y + 10],
        [cx - hw * 0.84, y + 22],
      ],
      col,
      W,
      1,
    );
  if (f.hat === "beanie") {
    p.ring(cx + 2, t - 52, 19, 18, f.hatColor === "white" ? "#fff" : "#fff", 9);
    p.shape(
      [
        [cx - hw * 0.78, t + 22],
        [cx - hw * 0.68, t - 14],
        [cx - 28, t - 38],
        [cx + 28, t - 38],
        [cx + hw * 0.68, t - 14],
        [cx + hw * 0.78, t + 22],
        [cx, t + 8],
      ],
      c,
      W,
      1,
      () => {
        for (const q of [-0.4, 0, 0.4])
          p.ink(
            spline([
              [cx + hw * q, t + 10],
              [cx + hw * q * 0.7, t - 34],
            ]),
            5,
            false,
            hi,
          );
      },
    );
    cuff(t + 18, c);
    deco = [cx - 42, t + 10];
  }
  if (f.hat === "santa") {
    p.shape(
      [
        [cx - hw * 0.76, t + 22],
        [cx - hw * 0.5, t - 32],
        [cx + 4, t - 66],
        [cx + 60, t - 52],
        [cx + 100, t - 4],
        [cx + 84, t + 4],
        [cx + 64, t - 4],
        [cx + hw * 0.7, t + 22],
        [cx, t + 8],
      ],
      c,
      W,
      1,
      () =>
        p.ink(
          spline([
            [cx + 30, t - 34],
            [cx + 52, t - 22],
            [cx + 62, t - 4],
          ]),
          5,
          false,
          K,
        ),
    );
    p.ring(cx + 97, t + 6, 17, 17, "#fff", 9);
    cuff(t + 18, "#fff");
    deco = [cx - 42, t + 12];
  }
  if (f.hat === "bucket")
    p.group(`rotate(7 ${cx} ${t})`, () => {
      p.line(
        [
          [cx - 50, t + 14],
          [cx - 96, t - 6],
          [cx - 58, t - 34],
        ],
        6,
        0.5,
      );
      p.shape(
        [
          [cx - 60, t + 18],
          [cx - 52, t - 30],
          [cx - 43, t - 76],
          [cx, t - 82],
          [cx + 43, t - 76],
          [cx + 52, t - 30],
          [cx + 60, t + 18],
          [cx, t + 28],
        ],
        c,
        W,
        1,
        () =>
          p.ink(
            [
              [cx - 27, t - 58],
              [cx - 33, t - 16],
            ],
            6,
            false,
            hi,
          ),
      );
      p.line(
        [
          [cx - 44, t - 62],
          [cx, t - 56],
          [cx + 44, t - 62],
        ],
        6,
        0.5,
      );
      f.hatDecoration !== "none" && decorate(p, f.hatDecoration, cx, t - 14);
    });
  if (f.hat === "straw") {
    p.shape(
      [
        [cx - 50, t + 10],
        [cx - 46, t - 30],
        [cx - 20, t - 48],
        [cx + 20, t - 48],
        [cx + 46, t - 30],
        [cx + 50, t + 10],
      ],
      c,
      W,
      1,
      () =>
        p.ink(
          spline([
            [cx - 60, t - 6],
            [cx, t],
            [cx + 60, t - 6],
          ]),
          15,
          false,
          "#d8453e",
        ),
    );
    p.shape(
      [
        [cx - 116, t + 14],
        [cx - 60, t + 4],
        [cx, t + 8],
        [cx + 60, t + 4],
        [cx + 116, t + 14],
        [cx + 74, t + 30],
        [cx, t + 34],
        [cx - 74, t + 30],
      ],
      c,
      W,
      1.2,
    );
    for (const q of [-70, -30, 30, 70])
      p.line(
        [
          [cx + q, t + 17],
          [cx + q + 12, t + 19],
        ],
        4,
        0,
        "#96694a",
      );
    deco = [cx - 34, t - 6];
  }
  if (f.hat === "earmuffs") {
    const y = g.hy - 8;
    p.line(
      [
        [cx - hw, y - 16],
        [cx - hw * 0.72, t - 4],
        [cx, t - 26],
        [cx + hw * 0.72, t - 4],
        [cx + hw, y - 16],
      ],
      15,
      0.6,
    );
    p.line(
      [
        [cx - hw * 0.7, t - 3],
        [cx, t - 25],
        [cx + hw * 0.7, t - 3],
      ],
      5,
      0.3,
      c,
    );
    for (const d of [-1, 1])
      p.shape(
        Array.from({ length: 8 }, (_, a) => [
          cx + d * (hw + 3) + 20 * Math.cos((a / 8) * TAU),
          y + 27 * Math.sin((a / 8) * TAU),
        ]),
        c,
        9,
        1.2,
      );
    deco = [cx - hw * 0.55, t];
  }
  if (deco && f.hatDecoration !== "none") decorate(p, f.hatDecoration, ...deco);
}
function decorate(p, k, x, y) {
  if (k === "holly") {
    for (const s of [-1, 1])
      p.shape(
        [
          [x, y],
          [x + s * 12, y - 14],
          [x + s * 32, y - 13],
          [x + s * 26, y + 4],
          [x + s * 10, y + 7],
        ],
        "#5f9e57",
        6.5,
        0.5,
      );
    p.ring(x, y + 1, 7, 7, "#d8453e", 5.5);
  }
  if (k === "flower") {
    for (let i = 0; i < 5; i++)
      p.ring(
        x + 12 * Math.cos((i / 5) * TAU - 1.57),
        y + 12 * Math.sin((i / 5) * TAU - 1.57),
        9,
        9,
        "#f0a0ac",
        5.5,
      );
    p.ring(x, y, 6, 6, "#f5c542", 4);
  }
  if (k === "ribbon") {
    for (const s of [-1, 1])
      p.shape(
        [
          [x, y],
          [x + s * 26, y - 15],
          [x + s * 28, y + 13],
        ],
        "#d8453e",
        6.5,
        0.4,
      );
    p.ring(x, y, 7, 7, "#d8453e", 5.5);
  }
}

/** features: AI가 준 JSON. opt.caption=true 면 손글씨 말풍선 추가(Gaegu 폰트 필요). opt.seed 로 선의 삐뚤빼뚤함을 고정 */
export function renderSnowman(features, opt = {}) {
  const f = normalize(features),
    g = layout(f),
    p = new Pen(opt.seed ?? 7, opt.id ?? "sm");
  arm(p, g, "left", f.leftArm);
  arm(p, g, "right", f.rightArm);
  torso(p, g, f.scarf !== "none");
  const bc = COLORS[f.buttonColor],
    y0 = g.neck + (f.scarf === "none" ? 40 : 62),
    gap = Math.min(42, (g.bot - 26 - y0) / Math.max(1, f.buttons - 1)),
    bx =
      g.cx -
      (f.scarf === "long" && f.scarfSide === "left"
        ? -14
        : f.scarf === "long"
          ? 14
          : 0);
  for (let i = 0; i < f.buttons; i++)
    f.buttonColor === "black"
      ? p.coal(bx + (i % 2 ? 3 : 0), y0 + i * gap, 9.5)
      : p.ring(bx + (i % 2 ? 3 : 0), y0 + i * gap, 9.5, 9.5, bc, 6);
  scarf(p, g, f);
  face(p, g, f);
  hat(p, g, f);
  const cap = opt.caption
    ? `<text x="342" y="34" text-anchor="middle" transform="rotate(-3 342 34)" font-family="Gaegu" font-weight="700" font-size="52" fill="${K}">${CAPTIONS[f.mood]}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-15 -15 430 430" role="img" aria-label="눈사람 캐릭터"><g stroke-linecap="round" stroke-linejoin="round">${p.o.join("")}</g>${cap}</svg>`;
}
