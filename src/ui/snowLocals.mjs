// 지역마다 다른 눈사람: 차림, 판넬에 붙는 상징물, 그리고 그 지역 말 한마디.
// 지역을 놀릴 때 쓰이는 것은 넣지 않습니다.
// - 소품: 감자(감자바우·감자국), 감귤(감귤국), 하르방, 홍어, 과메기 등
// - 말투: -드래요, -당께, -유, -노 처럼 흉내 내며 놀리는 말끝
// - 차림·표정: 시골스럽게 과장한 모습, 충청도를 멍하거나 느리게 그리는 표정
const K =
  'stroke="#1b1a1c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const LEAF = `fill="#5fa657" ${K}`;
// 모두 48×48 칸에 그립니다.
const ICONS = {
  스노보드: `<path d="M8 9Q13 3 19 9L40 33Q45 39 39 43T29 41L8 17Q5 13 8 9Z" fill="#4c86c6" ${K}/><path d="M17 21l7-6M27 33l7-6" stroke="#fff" stroke-width="5"/><path d="M12 14l3-3" stroke="#f2b63c" stroke-width="4"/>`,
  소나무: `<path d="M21 34h6v10h-6Z" fill="#9a5a33" ${K}/><path d="M24 3L35 16H30L39 27H33L42 37H6L15 27H9L18 16H13Z" ${LEAF}/>`,
  대추: `<path d="M24 12Q23 6 28 3M26 8Q36 2 40 10Q31 14 26 8Z" ${LEAF}/><ellipse cx="17" cy="28" rx="10" ry="14" fill="#b5443a" ${K}/><ellipse cx="32" cy="31" rx="9" ry="12" fill="#cf5b48" ${K}/>`,
  한라산: `<path d="M3 41L17 13Q24 17 31 13L45 41Z" fill="#6fae74" ${K}/><path d="M17 13Q24 17 31 13L36 24L30 21L25 27L19 21L12 24Z" fill="#fff" ${K}/>`,
  유채꽃: `<path d="M24 46V26M24 40Q14 40 12 32Q21 31 24 40Z" ${LEAF}/>${[
    0, 90, 180, 270,
  ]
    .map(
      (a) =>
        `<ellipse cx="24" cy="9" rx="7" ry="8" transform="rotate(${a} 24 18)" fill="#f9cf3c" ${K}/>`,
    )
    .join("")}<circle cx="24" cy="18" r="4" fill="#e89a2c" ${K}/>`,
  섬: `<path d="M7 33L17 10L24 20L31 7L42 33Z" fill="#6fae74" ${K}/><path d="M3 34Q9 29 15 34T27 34T39 34L45 34V43H3Z" fill="#6fb3d9" ${K}/>`,
  탑: `<path d="M21 6h6v9h-6Z" fill="#e9eef2" ${K}/><path d="M24 2v4" ${K}/><path d="M15 15h18l-3 8H18Z" fill="#f2b63c" ${K}/><path d="M21 23h6l3 21H18Z" fill="#e9eef2" ${K}/>`,
  기와: `<path d="M4 21Q14 18 24 7Q34 18 44 21Q40 25 36 24H12Q8 25 4 21Z" fill="#54698a" ${K}/><path d="M12 24h24v8H12Z" fill="#3f8f5f" ${K}/><path d="M14 32h6v12h-6ZM28 32h6v12h-6Z" fill="#d9634f" ${K}/>`,
  포도: `<path d="M24 12V4M24 7Q34 1 38 9Q30 14 24 7Z" ${LEAF}/>${[
    [15, 18],
    [24, 17],
    [33, 18],
    [19, 27],
    [29, 27],
    [24, 36],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#8b6fc0" ${K}/>`)
    .join("")}`,
  밤: `<path d="M24 5Q44 18 41 31Q36 38 24 38Q12 38 7 31Q4 18 24 5Z" fill="#9a5a33" ${K}/><path d="M7 31Q12 27 24 27T41 31Q38 42 24 42T7 31Z" fill="#e3bd8a" ${K}/>`,
  인삼: `<path d="M24 12V5M24 9Q15 1 10 8Q17 13 24 9ZM24 9Q33 1 38 8Q31 13 24 9Z" ${LEAF}/><path d="M18 14Q24 9 30 14Q33 22 29 28L35 42L26 33L23 45L20 32L11 40L19 26Q15 20 18 14Z" fill="#f0d5a0" ${K}/>`,
  비빔밥: `<path d="M5 22h38Q42 42 24 42T5 22Z" fill="#6c5146" ${K}/><ellipse cx="24" cy="21" rx="20" ry="9" fill="#fff8ea" ${K}/><path d="M8 19Q13 13 20 13L22 20Z" fill="#5fa657"/><path d="M40 19Q35 13 28 13L26 20Z" fill="#ee8a35"/><circle cx="24" cy="21" r="5" fill="#f9c83c" ${K}/>`,
  부채: `<path d="M24 42L5 20Q24 -2 43 20Z" fill="#fdf1d8" ${K}/><path d="M24 42L14 12M24 42V8M24 42L34 12" stroke="#c58d4d" stroke-width="2"/><circle cx="24" cy="21" r="4" fill="#e8799a"/><path d="M24 40v5" ${K}/>`,
  찻잎: `<path d="M24 44V22" ${K}/><path d="M24 24Q14 14 24 3Q34 14 24 24ZM24 34Q7 34 6 18Q21 18 24 34ZM24 34Q41 34 42 18Q27 18 24 34Z" ${LEAF}/>`,
  유자: `<circle cx="24" cy="27" r="16" fill="#f6d342" ${K}/><path d="M17 23h.1M28 20h.1M32 30h.1M20 34h.1" ${K} opacity=".55"/><path d="M24 11Q32 1 40 7Q35 15 24 11Z" ${LEAF}/>`,
  사과: `<path d="M24 15Q34 8 41 18Q44 32 32 42Q24 38 16 42Q4 32 7 18Q14 8 24 15Z" fill="#e2574c" ${K}/><path d="M24 15Q24 8 28 4" fill="none" ${K}/><path d="M28 9Q36 3 40 9Q34 14 28 9Z" ${LEAF}/>`,
  대게: `<path d="M12 30L4 38M15 33L9 43M36 30L44 38M33 33L39 43M12 23Q3 20 6 9M36 23Q45 20 42 9" fill="none" ${K}/><path d="M2 8Q7 1 11 9Q7 13 2 8ZM46 8Q41 1 37 9Q41 13 46 8Z" fill="#ee7b45" ${K}/><ellipse cx="24" cy="27" rx="14" ry="10" fill="#ee7b45" ${K}/><path d="M19 25h.1M29 25h.1" stroke="#1b1a1c" stroke-width="5" stroke-linecap="round"/>`,
  동백: `<path d="M9 40Q3 28 14 26Q20 34 9 40ZM39 40Q45 28 34 26Q28 34 39 40Z" ${LEAF}/>${[
    0, 72, 144, 216, 288,
  ]
    .map(
      (a) =>
        `<ellipse cx="24" cy="12" rx="8" ry="9" transform="rotate(${a} 24 23)" fill="#e0556a" ${K}/>`,
    )
    .join("")}<circle cx="24" cy="23" r="6" fill="#f9c83c" ${K}/>`,
  갈매기: `<path d="M8 27Q3 14 12 8Q16 20 25 21Q30 12 37 15L45 18L38 21Q38 36 24 36Q13 36 8 27Z" fill="#fff" ${K}/><path d="M37 15L46 18L38 21Z" fill="#f2b63c" ${K}/><path d="M20 36v7M27 36v7" ${K}/><path d="M33 18h.1" stroke="#1b1a1c" stroke-width="4" stroke-linecap="round"/>`,
};
const url = new Map(
  Object.entries(ICONS).map(([name, body]) => [
    name,
    "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 50 50">${body}</svg>`,
      ),
  ]),
);
export const iconOf = (name) => url.get(name);

// looks: 그 지역 눈사람들이 돌려 입는 차림. 표지판에는
// "얼마나(amount: 조금·꽤·많이·엄청) + 왔어요(came)/온대요(coming)"를 그 지역 말로 적습니다.
// 사투리는 국립국어원 자료 등에서 쓰임을 확인한 말만 넣고, 마땅치 않은 곳은 표준어로 둡니다.
const scarf = (scarfColor, scarf = "long", scarfPattern = "solid") => ({
  scarf,
  scarfColor,
  scarfPattern,
});
export const LOCALS = {
  수도권: {
    icons: ["탑", "기와"],
    amount: ["조금", "꽤", "많이", "엄청"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      { hat: "gat", outfit: "hanbok", outfitColor: "pink" },
      { hat: "headphones", hatColor: "navy", ...scarf("blue") },
      { hat: "top_hat", hatDecoration: "ribbon", ...scarf("red", "bowtie") },
      { hat: "beret", hatColor: "red", accessory: "glasses" },
      { kind: "cat", ...scarf("navy", "necktie") },
    ],
  },
  강원: {
    icons: ["스노보드", "소나무"],
    amount: ["쪼매", "꽤", "많이", "엄청"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      { hat: "trapper", hatColor: "brown", ...scarf("green") },
      { kind: "bear", ...scarf("yellow", "short") },
      {
        hat: "beanie",
        hatColor: "blue",
        accessory: "goggles",
        accessoryColor: "orange",
      },
      { hat: "antlers", ...scarf("red", "long", "check") },
      { hat: "earmuffs", hatColor: "green", ...scarf("orange", "short") },
    ],
  },
  충북: {
    icons: ["포도", "대추"],
    amount: ["쪼매", "꽤", "마이", "엄청"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      { hat: "beanie", hatColor: "purple", ...scarf("green", "short") },
      { kind: "rabbit", ...scarf("purple", "long", "stripe") },
      { hat: "beret", hatColor: "purple", ...scarf("yellow", "bowtie") },
      { hat: "earmuffs", hatColor: "green", eyes: "coal" },
    ],
  },
  충남: {
    icons: ["밤", "인삼"],
    amount: ["쪼그매", "꽤", "많이", "엄청"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      { hat: "crown", hatColor: "yellow", ...scarf("blue", "short") },
      { hat: "beanie", hatColor: "brown", ...scarf("yellow", "long", "check") },
      {
        kind: "dog",
        hat: "cap",
        hatColor: "navy",
        ...scarf("yellow", "short"),
      },
      { hat: "top_hat", hatDecoration: "star", ...scarf("green", "bowtie") },
    ],
  },
  전북: {
    icons: ["비빔밥", "부채"],
    amount: ["조깨", "솔찬히", "많이", "겁나게"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      { hat: "chef", ...scarf("green", "bowtie") },
      { hat: "gat", outfit: "hanbok", outfitColor: "blue" },
      { kind: "rabbit", ...scarf("orange", "bowtie") },
      { hat: "bucket", hatColor: "green", ...scarf("yellow", "short") },
    ],
  },
  전남: {
    icons: ["찻잎", "유자"],
    amount: ["쪼매", "솔찬히", "많이", "겁나게"],
    came: "왔어요",
    coming: "온대요",
    looks: [
      {
        hat: "beret",
        hatColor: "green",
        hatDecoration: "leaf",
        ...scarf("yellow", "short"),
      },
      { hat: "beanie", hatColor: "green", ...scarf("yellow", "long") },
      { kind: "cat", ...scarf("green", "bell") },
      { hat: "sprout", ...scarf("yellow", "bowtie"), eyes: "button" },
    ],
  },
  경북: {
    icons: ["사과", "대게"],
    amount: ["쪼매", "꽤", "마이", "억수로"],
    came: "왔니더",
    coming: "오니더",
    looks: [
      { hat: "top_hat", hatDecoration: "flower", ...scarf("red", "short") },
      { hat: "beanie", hatColor: "red", ...scarf("green", "short") },
      { kind: "bear", ...scarf("red", "long") },
      { hat: "cap", hatColor: "green", accessory: "glasses" },
    ],
  },
  경남: {
    icons: ["동백", "갈매기"],
    amount: ["쪼매", "꽤", "마이", "억수로"],
    came: "왔어예",
    coming: "온대예",
    looks: [
      {
        hat: "beanie",
        hatColor: "blue",
        ...scarf("yellow", "short", "stripe"),
      },
      { hat: "cap", hatColor: "navy", ...scarf("red", "short", "stripe") },
      { hat: "earmuffs", hatColor: "pink", ...scarf("pink", "bowtie") },
      {
        hat: "beret",
        hatColor: "navy",
        hatDecoration: "flower",
        ...scarf("blue"),
      },
    ],
  },
  제주: {
    icons: ["한라산", "유채꽃"],
    amount: ["조꼼", "제벱", "하영", "하영"],
    came: "왓수다",
    coming: "오쿠다",
    looks: [
      {
        hat: "beanie",
        hatColor: "yellow",
        hatDecoration: "flower",
        ...scarf("green", "short"),
      },
      {
        kind: "rabbit",
        hat: "earmuffs",
        hatColor: "yellow",
        ...scarf("blue", "long"),
      },
    ],
  },
  울릉: {
    icons: ["섬"],
    amount: ["조금", "꽤", "많이", "엄청"],
    came: "왔어요",
    coming: "온대요",
    looks: [{ hat: "trapper", hatColor: "orange", ...scarf("blue", "short") }],
  },
};

// 눈에 파묻힌 눈사람의 말. 급한 상황이라 어느 지역이든 표준어로 씁니다.
export const HELP = [
  "살려 주세요!",
  "눈에 갇혔어요!",
  "저 여기 있어요!",
  "꺼내 주세요!",
];
const picture = (width, height, body, rest = "") =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${rest}>${body}</svg>`,
  );
// 눈사람 앞을 덮는 눈더미
export const DRIFT = picture(
  110,
  42,
  `<path d="M3 39Q0 24 15 20Q24 7 38 15Q48 6 58 14Q70 6 78 15Q92 9 97 21Q110 25 107 39Z" fill="#fff" ${K}/><path d="M22 28q5-4 10 0M78 27q5-4 10 0M50 31q4-3 8 0" fill="none" stroke="#a9c4d4" stroke-width="2.5" stroke-linecap="round"/>`,
  ' preserveAspectRatio="none"',
);
// 눈사람 그림의 둥근 밑을 잘라 바닥에 납작하게 앉힙니다. 그림 높이는 너비의 0.88배가 됩니다.
const seats = new Map();
export function seated(url) {
  if (!seats.has(url)) {
    const svg = decodeURIComponent(url.slice(url.indexOf(",") + 1))
      .replace('viewBox="-15 -15 430 430"', 'viewBox="-15 -15 430 378"')
      .replace(
        /^(<svg[^>]*>)([\s\S]*)<\/svg>$/,
        (_, open, body) =>
          `${open}<clipPath id="seat"><path d="M-15 -15H415V358H-15Z"/></clipPath><g clip-path="url(#seat)">${body}</g><path d="M93 358H307" stroke="#1b1a1c" stroke-width="9" stroke-linecap="round"/></svg>`,
      );
    seats.set(
      url,
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
    );
  }
  return seats.get(url);
}
// 눈사람 그림 위에 그대로 겹치는 기둥과 두 팔. 기둥은 위쪽이 오른쪽으로 기울고 끝이 같은 바닥에 닿습니다.
// 왼팔은 몸 앞을 가로질러 아래를, 오른팔은 기둥 뒤에서 살짝 나와 위를 쥡니다. 손은 동그란 주먹입니다.
const INK = 'stroke="#1b1a1c" stroke-linejoin="round" stroke-linecap="round"';
const GROUND = 86.7;
const poleX = (y) => 65.5 + (GROUND - y) * Math.tan(Math.PI / 18);
const fist = (y) =>
  `<circle cx="${poleX(y)}" cy="${y}" r="7.6" fill="#fff" ${INK} stroke-width="2.8"/>`;
// 어깨 쪽 끝은 테두리를 남기지 않아 몸에서 이어져 나온 것처럼 보입니다.
const arm = (d, [x, y], sleeve) =>
  `<path d="${d}" fill="none" ${INK} stroke-width="12"/><path d="${d}" fill="none" stroke="${sleeve}" stroke-width="6.6" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5.2" fill="${sleeve}"/>`;
const grips = new Map();
export function grip(sleeve = "#fff") {
  if (!grips.has(sleeve)) {
    const side = (dx) =>
      `${poleX(-20) + dx} -20L${poleX(GROUND) + dx} ${GROUND}`;
    grips.set(
      sleeve,
      picture(
        100,
        88,
        arm("M73 67Q79 64 75 57", [72, 67], sleeve) +
          `<path d="M${side(-5.5)}H${poleX(GROUND) + 5.5}L${poleX(-20) + 5.5} -20Z" fill="#b57c48" ${INK} stroke-width="3"/><path d="M${side(2)}" stroke="#94622f" stroke-width="2.4"/>` +
          fist(54) +
          arm("M31 70Q41 81 59 73", [31, 69], sleeve) +
          fist(71),
      ),
    );
  }
  return grips.get(sleeve);
}
// 나무판 두 장을 이어 못을 박은 표지판. 글자 길이에 맞춰 늘어납니다.
const V = 'vector-effect="non-scaling-stroke"';
export const PLANKS = picture(
  120,
  44,
  `<g ${INK} stroke-width="2.5"><path d="M3 4L60 2L116 3L117 11L115 12L118 18L2 19L1 12L4 10Z" fill="#e8b97f" ${V}/><path d="M2 19L118 18L119 27L116 29L118 41L62 43L4 42L2 33L5 31Z" fill="#e0ab6b" ${V}/></g><g fill="none" stroke="#b57a42" stroke-width="1.3" stroke-linecap="round"><path d="M8 7Q22 5 34 7M88 14Q100 12 110 14M8 24Q16 22 24 24M94 38Q104 36 113 38M7 38Q14 36 20 38" ${V}/></g>`,
  ' preserveAspectRatio="none"',
);
// 추위를 알리는 떨림 표시. 몸은 가만히 두고 둘레의 물결선만 추울수록 늘고 커집니다.
const wave = (x, y, n) => `M${x} ${y}${"q-4 3.5 0 7t0 7".repeat(n)}`;
const SHAKES = [
  [
    [28, 42, 1],
    [114, 44, 1],
  ],
  [
    [28, 34, 2],
    [19, 42, 1],
    [115, 40, 1],
  ],
  [
    [27, 28, 2],
    [18, 34, 2],
    [114, 32, 2],
    [123, 40, 1],
  ],
  [
    [27, 22, 3],
    [18, 28, 2],
    [114, 26, 3],
    [123, 32, 2],
    [24, 66, 1],
    [117, 68, 1],
  ],
];
export const BRR = SHAKES.map((lines) => {
  const d = lines.map((line) => wave(...line)).join("");
  return picture(
    128,
    100,
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#fff" stroke-width="7"/><path d="${d}" stroke="#2f86c4" stroke-width="3.5"/></g>`,
  );
});
