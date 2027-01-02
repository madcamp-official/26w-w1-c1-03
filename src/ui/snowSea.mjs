import { emoticonUrl } from "./emoticon.mjs";

// 겨울 지도의 바다에서 헤엄치는 해달, 물개, 눈사람. 장식이라 누를 수 없고, 읽어 주지도 않습니다.
// 휴대폰에서도 가볍도록 그림은 멈춰 두고 transform만 움직입니다.
const K =
  'stroke="#1b1a1c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const url = (width, height, body) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
// 배를 내놓고 누워 떠다니는 해달. 머리는 오른쪽입니다.
const otter = (held) =>
  url(
    140,
    96,
    `<path d="M30 66Q10 70 4 52Q16 46 34 56Z" fill="#7a5238" ${K}/><path d="M26 64Q30 48 62 48Q96 48 104 66Q96 86 62 86Q30 86 26 64Z" fill="#8f6344" ${K}/><path d="M36 62Q44 53 64 53Q88 53 94 64Q84 72 62 72Q42 72 36 62Z" fill="#d9b48c"/><path d="M34 54Q24 46 28 36Q40 38 42 52ZM46 51Q40 40 47 32Q57 38 54 50Z" fill="#7a5238" ${K}/><circle cx="88" cy="25" r="6" fill="#8f6344" ${K}/><circle cx="124" cy="25" r="6" fill="#8f6344" ${K}/><path d="M82 44Q82 18 106 18T130 44Q130 68 106 68T82 44Z" fill="#8f6344" ${K}/><path d="M88 48Q88 32 106 32T124 48Q124 64 106 64T88 48Z" fill="#f3dfc2"/><path d="M98 40h.1M115 40h.1" stroke="#1b1a1c" stroke-width="6.5" stroke-linecap="round"/><path d="M102 47h9l-4.5 5Z" fill="#1b1a1c" ${K}/><path d="M106.5 52q-5 6-9 2M106.5 52q5 6 9 2M92 50l-9-1M92 54l-8 3M121 50l9-1M121 54l8 3" fill="none" stroke="#1b1a1c" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="94" cy="49" rx="4" ry="2.5" fill="#f5a3a3"/><ellipse cx="119" cy="49" rx="4" ry="2.5" fill="#f5a3a3"/>${held}<path d="M60 74Q56 60 66 57M84 73Q88 61 79 57" fill="none" stroke="#1b1a1c" stroke-width="12" stroke-linecap="round"/><path d="M60 74Q56 60 66 57M84 73Q88 61 79 57" fill="none" stroke="#8f6344" stroke-width="5.5" stroke-linecap="round"/>`,
  );
// 고개를 들고 헤엄치는 물개
const seal = (extra = "") =>
  url(
    140,
    96,
    `<path d="M26 72Q8 76 4 58Q12 54 20 60Q20 46 30 46Q38 56 34 68Z" fill="#56616e" ${K}/><path d="M24 68Q40 50 72 52Q84 50 86 32Q88 10 110 10Q134 10 133 34Q132 50 124 62Q112 86 74 86Q38 86 24 68Z" fill="#6f7c8a" ${K}/><path d="M122 62Q112 82 78 82Q62 82 50 77Q84 76 98 60Q110 64 122 62Z" fill="#dfe5ea"/><path d="M80 70Q70 90 52 92Q54 76 68 66Z" fill="#56616e" ${K}/><path d="M105 30h.1M124 29h.1" stroke="#1b1a1c" stroke-width="7" stroke-linecap="round"/><path d="M106 28h.1M125 27h.1" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="117" cy="42" rx="11" ry="7.5" fill="#dfe5ea"/><path d="M113 37h8l-4 4Z" fill="#1b1a1c" ${K}/><path d="M117 42q-4 5-7 2M117 42q4 5 7 2M108 42l-10-2M108 46l-9 2M127 42l9-2M127 46l8 2" fill="none" stroke="#1b1a1c" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="101" cy="39" rx="4" ry="2.5" fill="#f5a3a3"/>${extra}`,
  );
const SEA = {
  otter: [
    // 조개를 든 해달
    otter(
      `<path d="M60 62Q60 46 72 46T84 62Q72 70 60 62Z" fill="#f6b7b0" ${K}/><path d="M72 47V64M66 49L67 64M78 49L77 64" stroke="#c9766e" stroke-width="2"/>`,
    ),
    // 눈덩이를 안은 해달
    otter(`<circle cx="72" cy="56" r="11" fill="#fff" ${K}/>`),
  ],
  seal: [
    seal(),
    // 목도리를 두른 물개
    seal(
      `<path d="M85 46Q104 60 129 50L127 60Q104 70 82 54Z" fill="#d9534f" ${K}/><path d="M90 58L80 76L92 79L101 63Z" fill="#d9534f" ${K}/>`,
    ),
  ],
};
const swimmer = (traits) =>
  emoticonUrl({ leftArm: "none", rightArm: "none", mood: "laugh", ...traits });
const SNOWMEN = [
  { hat: "none", accessory: "goggles", accessoryColor: "blue" },
  { hat: "beanie", hatColor: "red", mood: "bliss" },
  { kind: "penguin", mood: "smile" },
];
const ring = (color) =>
  url(
    100,
    44,
    `<path d="M4 20Q4 6 50 6T96 20Q96 38 50 38T4 20Z" fill="${color}" ${K}/><path d="M20 9L16 34M50 6V38M80 9L84 34" stroke="#fff" stroke-width="10"/><path d="M4 20Q4 6 50 6T96 20Q96 38 50 38T4 20Z" fill="none" ${K}/>`,
  );
const RINGS = [ring("#f2913d"), ring("#e8799a"), ring("#f2c43c")];
const WAVE = url(
  140,
  22,
  `<path d="M2 11Q13 1 24 11T46 11T68 11T90 11T112 11T138 11V22H2Z" fill="#bfd0da"/><path d="M2 11Q13 1 24 11T46 11T68 11T90 11T112 11T138 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
);

// [위도, 경도, 종류, 그림 번호, 크기, 나타나는 확대 단계]
export const SWIMMERS = [
  [36.1, 124.75, "seal", 1, 1, 0],
  [38.6, 129.65, "otter", 0, 0.85, 0],
  [35.95, 130.5, "otter", 1, 1, 0],
  [35.7, 130.25, "seal", 0, 0.6, 7],
  [33.75, 128.35, "snowman", 0, 1, 0],
  [34.5, 124.85, "snowman", 1, 1, 0],
  [37.95, 129.25, "snowman", 2, 0.9, 7.3],
  [37.15, 129.85, "otter", 0, 0.9, 7.3],
  [37.1, 125.75, "seal", 1, 0.9, 7.3],
  [35.5, 125.75, "snowman", 1, 0.9, 7.3],
  [34.15, 127.95, "seal", 0, 0.8, 7.3],
  [34.95, 129.65, "snowman", 0, 0.9, 7.3],
  [33.85, 126.35, "otter", 1, 0.8, 7.3],
];

function swimmerElement([, , kind, n, scale], i) {
  const el = document.createElement("div");
  el.className = "sea-swimmer " + kind;
  el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--size", scale);
  // 모두 같은 박자로 움직이지 않게 시작과 빠르기를 어긋나게 합니다.
  el.style.setProperty("--lap", 14 + (i % 4) * 3 + "s");
  el.style.setProperty("--late", -i * 3.7 + "s");
  const box = (className, ...children) => {
    const node = document.createElement("span");
    node.className = className;
    node.append(...children);
    return node;
  };
  const picture = (src, className) => {
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.className = className;
    return img;
  };
  const body = SEA[kind]
    ? [picture(SEA[kind][n], "body")]
    : [picture(swimmer(SNOWMEN[n]), "body"), picture(RINGS[n], "tube")];
  el.append(
    box("lane", box("turn", box("bob", ...body)), picture(WAVE, "wave")),
  );
  return el;
}

// 겨울 지도(평소 지도와 눈 쌓인 곳 지도)의 바다에 띄웁니다.
export function seaLife(map, Marker) {
  const shown = new Map();
  function update() {
    const zoom = map.getZoom(),
      view = map.getBounds();
    SWIMMERS.forEach((spot, i) => {
      const [lat, lng, , , , from] = spot;
      // 화면 밖이나 아직 이른 확대 단계에서는 만들지 않습니다.
      const want = zoom >= from && view.contains([lng, lat]);
      if (want === shown.has(i)) return;
      if (!want) {
        shown.get(i).remove();
        shown.delete(i);
        return;
      }
      const el = swimmerElement(spot, i);
      shown.set(
        i,
        new Marker({ element: el }).setLngLat([lng, lat]).addTo(map),
      );
      // 게시물 표시를 가리지 않게 맨 아래에 깝니다.
      map.getCanvas().after(el);
    });
  }
  map.on("moveend", update);
  update();
}
