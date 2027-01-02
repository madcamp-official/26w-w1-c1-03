// Original illustrated images in a muted watercolour palette. The sea pattern
// repeats in world coordinates; trees stand on woodland seen from far away.
const star = (x, y, r) =>
  `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1Q.1 -.1 .8 0 Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1" fill="#c9a560"/>`;
// 모두 64×90 칸에 그리고, 빛은 왼쪽에서 들어옵니다. 눈과 그림자 색을 맞춰 한 사람이 그린 듯 보이게 합니다.
const tree = (light, dark, shadow, body) =>
  `<defs><linearGradient id="g" x2="1" y2=".4"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
<ellipse cx="32" cy="82" rx="${shadow}" ry="${shadow / 4}" fill="#a78d7c" opacity=".45"/>${body}`;
const trunk = (x, y, w = 6) =>
  `<path d="M${x - w / 2} ${y}H${x + w / 2}V82H${x - w / 2}Z" fill="#8a6a55"/>`;
const leaf = (d) => `<path d="${d}" fill="url(#g)"/>`;
const snow = (d) => `<path d="${d}" fill="#fff" opacity=".92"/>`;
const slim = (x, top, k) => {
  // 세 단으로 된 가는 가문비나무. k는 폭입니다.
  const h = 74 - top,
    y = (t) => top + h * t;
  return (
    trunk(x, 70, 4) +
    leaf(
      `M${x} ${top}Q${x - k * 0.3} ${y(0.25)} ${x - k * 0.6} ${y(0.38)}L${x - k * 0.35} ${y(0.38)}Q${x - k * 0.5} ${y(0.58)} ${x - k * 0.85} ${y(0.7)}L${x - k * 0.5} ${y(0.7)}Q${x - k * 0.7} ${y(0.9)} ${x - k} ${y(1)}Q${x} ${y(1.08)} ${x + k} ${y(1)}Q${x + k * 0.7} ${y(0.9)} ${x + k * 0.5} ${y(0.7)}L${x + k * 0.85} ${y(0.7)}Q${x + k * 0.5} ${y(0.58)} ${x + k * 0.35} ${y(0.38)}L${x + k * 0.6} ${y(0.38)}Q${x + k * 0.3} ${y(0.25)} ${x} ${top}Z`,
    ) +
    snow(
      `M${x} ${top}Q${x - k * 0.3} ${y(0.25)} ${x - k * 0.6} ${y(0.38)}Q${x - k * 0.1} ${y(0.34)} ${x + k * 0.1} ${y(0.24)}ZM${x - k * 0.85} ${y(0.7)}Q${x - k * 0.1} ${y(0.68)} ${x + k * 0.3} ${y(0.5)}Q${x - k * 0.1} ${y(0.56)} ${x - k * 0.45} ${y(0.53)}ZM${x - k} ${y(1)}Q${x - k * 0.1} ${y(0.98)} ${x + k * 0.5} ${y(0.82)}Q${x - k * 0.1} ${y(0.87)} ${x - k * 0.62} ${y(0.84)}Z`,
    )
  );
};
const trees = [
  // 전나무
  tree(
    "#86a873",
    "#54794f",
    21,
    trunk(32, 68) +
      leaf(
        "M32 4Q27 20 17 29L23 28Q18 41 9 48L17 47Q13 62 3 70Q32 80 61 70Q51 62 47 47L55 48Q46 41 41 28L47 29Q37 20 32 4Z",
      ) +
      snow(
        "M32 4Q27 20 17 29Q25 29 31 23Q38 30 47 29Q37 20 32 4ZM9 48Q20 47 25 40Q29 46 35 40Q42 48 55 48L49 44Q41 42 37 35Q31 39 25 35Q20 42 9 48ZM3 70Q14 69 21 62Q29 70 37 62Q46 70 61 70L54 65Q44 62 39 56Q31 61 23 55Q16 64 3 70Z",
      ),
  ),
  // 가문비나무
  tree("#93ab86", "#5d7d63", 13, slim(32, 2, 17)),
  // 가지가 층층이 퍼진 소나무
  tree(
    "#a9bbaa",
    "#748f80",
    17,
    `<path d="M30 82Q33 55 30 26L34 26Q36 55 36 82ZM32 52L17 44M33 62L50 53" fill="#8a6a55" stroke="#8a6a55" stroke-width="2.5"/>` +
      leaf(
        "M14 25Q14 14 25 14Q30 5 40 10Q51 11 50 21Q46 29 34 27Q22 31 14 25ZM3 45Q5 35 15 37Q24 32 30 40Q31 48 20 49Q9 52 3 45ZM34 53Q37 42 47 44Q59 42 61 52Q58 60 47 58Q38 60 34 53Z",
      ) +
      snow(
        "M14 23Q15 14 25 14Q30 5 40 10Q49 11 50 19Q43 16 38 20Q31 14 25 21Q19 18 14 23ZM4 43Q6 35 15 37Q24 32 29 39Q23 38 19 42Q12 39 4 43ZM35 51Q38 42 47 44Q58 42 60 50Q53 47 49 51Q42 47 35 51Z",
      ),
  ),
  // 둥글고 통통한 어린 나무
  tree(
    "#a3bd8c",
    "#6b8f62",
    19,
    trunk(32, 70) +
      leaf(
        "M32 24Q41 30 44 40Q52 44 51 53Q60 60 57 70Q46 79 32 77Q18 79 7 70Q4 60 13 53Q12 44 20 40Q23 30 32 24Z",
      ) +
      snow(
        "M32 24Q23 30 20 40Q26 41 30 36Q34 40 40 36Q38 28 32 24ZM13 53Q12 46 18 42Q20 49 27 50Q21 55 13 53ZM7 69Q5 61 11 56Q14 65 25 66Q17 72 7 69ZM38 52Q44 54 49 49Q52 55 46 57Q40 57 38 52ZM38 69Q46 71 54 65Q56 71 48 73Q41 74 38 69Z",
      ),
  ),
  // 나란히 선 두 그루
  tree("#8ea780", "#587a58", 23, slim(44, 30, 13) + slim(21, 14, 15)),
  // 빨간 열매가 달린 덤불
  tree(
    "#94ad80",
    "#62845c",
    18,
    leaf(
      "M13 80Q7 70 15 64Q17 53 28 56Q38 49 45 59Q56 62 51 73Q53 79 49 81Q31 86 13 80Z",
    ) +
      snow(
        "M14 67Q17 53 28 56Q38 49 45 59Q53 61 52 69Q46 63 40 67Q33 59 27 66Q20 62 14 67Z",
      ) +
      [
        [20, 73],
        [31, 75],
        [37, 72],
        [45, 76],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#b8434a"/>`)
        .join(""),
  ),
];
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function sea() {
  const waves = [
    [16, 52],
    [150, 26],
    [88, 164],
    [190, 216],
    [184, 119],
  ]
    .map(
      ([x, y]) =>
        `<path d="M${x} ${y}q6 6 12 0q6 6 12 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`,
    )
    .join("");
  return `<rect width="256" height="256" fill="#bfd0d8"/>${waves}${star(75, 92, 6)}${star(212, 68, 4)}${star(137, 210, 5)}`;
}
let decodedSpritesPromise = null;

function loadWinterSprites() {
  if (!decodedSpritesPromise) {
    const images = [
      ["sea", svg(256, 256, sea())],
      ...trees.map((body, i) => ["tree-" + i, svg(64, 90, body)]),
    ];
    decodedSpritesPromise = Promise.all(
      images.map(async ([name, source]) => {
        const img = new Image();
        img.src =
          "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
        await img.decode();
        return [name, img];
      }),
    ).catch((err) => {
      decodedSpritesPromise = null;
      throw err;
    });
  }
  return decodedSpritesPromise;
}

export async function decorate(map, isClosed) {
  const decoded = await loadWinterSprites();
  if (isClosed()) return;
  for (const [name, img] of decoded) {
    if (!map.hasImage(name)) map.addImage(name, img, { pixelRatio: 2 });
  }
  map.setPaintProperty("ocean", "fill-pattern", "sea");
  plant(map);
}

// 같은 자리에는 언제나 같은 나무가 서도록 좌표로 난수를 만듭니다.
function random(i, j, k) {
  let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ (k * 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// 나무 종류별 비율과 기본 크기
const mix = [
  [0.28, 0.4],
  [0.5, 0.36],
  [0.66, 0.44],
  [0.82, 0.36],
  [0.93, 0.42],
  [1, 0.36],
];
// 숲 위에 나무를 불규칙하게 심습니다. 가까이 확대하면 사라지고 길만 남습니다.
function plant(map) {
  const first = 7,
    last = 11,
    spacing = 58;
  map.addSource("trees", {
    type: "geojson",
    data: { type: "FeatureCollection", features: [] },
  });
  map.addLayer(
    {
      id: "trees",
      type: "symbol",
      source: "trees",
      minzoom: first,
      maxzoom: last,
      layout: {
        "icon-image": ["concat", "tree-", ["get", "kind"]],
        "icon-size": ["get", "size"],
        "icon-anchor": "bottom",
        "icon-padding": 0,
      },
      paint: {
        "icon-opacity": ["interpolate", ["linear"], ["zoom"], 10, 1, 11, 0],
      },
    },
    "streets-text",
  );
  let seen;
  map.on("idle", () => {
    const zoom = map.getZoom(),
      view = zoom + "/" + map.getCenter();
    if (view === seen) return;
    seen = view;
    if (zoom < first || zoom >= last) return;
    // 현재 화면에 숲 타일이 없으면 셀 단위 조회 루프를 즉시 생략합니다.
    if (!map.queryRenderedFeatures({ layers: ["woods"] }).length) {
      map.getSource("trees").setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const cells = (512 * 2 ** Math.floor(zoom)) / spacing,
      { width, height } = map.getCanvas().getBoundingClientRect(),
      features = [];
    const cell = ([x, y]) => {
      const { lng, lat } = map.unproject([x, y]),
        r = (lat * Math.PI) / 180;
      return [
        ((lng + 180) / 360) * cells,
        ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * cells,
      ];
    };
    const [left, top] = cell([0, 0]),
      [right, bottom] = cell([width, height]);
    for (let i = Math.floor(left); i <= right; i++)
      for (let j = Math.floor(top); j <= bottom; j++) {
        if (random(i, j, 1) < 0.34) continue;
        const x = (i + random(i, j, 2)) / cells,
          y = (j + random(i, j, 3)) / cells,
          lng = x * 360 - 180,
          lat = (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
        if (
          !map.queryRenderedFeatures(map.project([lng, lat]), {
            layers: ["woods"],
          }).length
        )
          continue;
        const pick = random(i, j, 4),
          kind = mix.findIndex(([limit]) => pick < limit);
        features.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: [lng, lat] },
          properties: {
            kind,
            size: mix[kind][1] * (0.68 + random(i, j, 5) * 0.64),
          },
        });
      }
    map.getSource("trees").setData({ type: "FeatureCollection", features });
  });
}
