import { emoticonUrl } from "./emoticon.mjs";

// 겨울 지도의 바다에서 헤엄치는 범고래와 눈사람. 장식이라 누를 수 없고, 읽어 주지도 않습니다.
// 휴대폰에서도 가볍도록 그림은 멈춰 두고 transform만 움직입니다.
const K =
  'stroke="#1b1a1c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const url = (width, height, body) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  );
// 오른쪽을 보고 헤엄칩니다.
const orca = (extra = "") =>
  url(
    140,
    96,
    `<path d="M24 56Q6 54 4 36Q18 36 26 45Q28 30 42 28Q44 44 34 56Z" fill="#2b3240" ${K}/><path d="M66 32Q66 12 82 6Q82 22 92 32Z" fill="#2b3240" ${K}/><path d="M26 54Q46 28 86 28Q128 28 132 56Q132 80 94 82Q50 82 26 54Z" fill="#2b3240" ${K}/><path d="M131 62Q126 80 94 80Q66 80 48 69Q72 72 88 66Q108 58 131 62Z" fill="#fff"/><ellipse cx="104" cy="44" rx="11" ry="6.5" transform="rotate(-14 104 44)" fill="#fff"/><circle cx="114" cy="53" r="3.6" fill="#fff"/><circle cx="114.5" cy="53" r="2.4" fill="#1b1a1c"/><path d="M118 65q5 3 10-1" fill="none" ${K}/><ellipse cx="108" cy="64" rx="5" ry="3" fill="#f5a3a3"/><path d="M78 68Q74 88 58 90Q58 76 66 66Z" fill="#2b3240" ${K}/>${extra}`,
  );
const ORCAS = [
  orca(),
  // 물을 뿜는 범고래
  orca(
    `<path d="M100 25V12M100 13Q98 3 88 7M100 13Q102 3 112 7" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M100 25V12M100 13Q98 3 88 7M100 13Q102 3 112 7" fill="none" stroke="#4c86c6" stroke-width="3.5" stroke-linecap="round"/>`,
  ),
  // 목도리를 두른 범고래
  orca(
    `<path d="M84 29Q92 54 86 81L96 82Q102 54 95 29Z" fill="#d9534f" ${K}/><path d="M88 74L76 92L88 94L97 80Z" fill="#d9534f" ${K}/>`,
  ),
];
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
  [36.1, 124.75, "orca", 1, 1, 0],
  [38.75, 129.9, "orca", 0, 0.85, 0],
  [35.95, 130.5, "orca", 2, 1, 0],
  [35.7, 130.25, "orca", 0, 0.6, 7],
  [33.75, 128.35, "snowman", 0, 1, 0],
  [34.2, 125.1, "snowman", 1, 1, 0],
  [37.95, 129.25, "snowman", 2, 0.9, 7.3],
  [37.15, 129.85, "orca", 1, 0.9, 7.3],
  [37.1, 125.75, "orca", 2, 0.9, 7.3],
  [35.5, 125.75, "snowman", 1, 0.9, 7.3],
  [34.15, 127.95, "orca", 0, 0.8, 7.3],
  [34.95, 129.65, "snowman", 0, 0.9, 7.3],
  [33.85, 126.35, "orca", 1, 0.8, 7.3],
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
  const body =
    kind === "orca"
      ? [picture(ORCAS[n], "body")]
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
