import { emoticonUrl } from "./emoticon.mjs";
import { DRIFT, HELP, iconOf, LOCALS } from "./snowLocals.mjs";

// 눈 지도에서 cm 판넬을 들고 서 있는 눈사람들. 차림과 소품은 지역마다 다릅니다.
const MITTENS = ["#d9534f", "#3f8f5f", "#f2b63c", "#4c86c6", "#8a63b5"];
// 기상청 대설경보 기준(20cm)만큼 쌓이면 눈사람도 파묻힙니다.
export const BURIED = 20;
export const isBuried = (cm) => Math.round(cm) >= BURIED;
// 눈이 깊을수록 신나다가, 파묻히면 웁니다.
const MOODS = [
  [BURIED - 0.5, ["shock", "cry"]],
  [10, ["laugh", "bliss", "laugh"]],
  [5, ["smile", "wink", "bliss"]],
  [0, ["calm", "smile", "wink"]],
];
const hash = (text) => {
  let n = 7;
  for (const c of text) n = (Math.imul(n, 31) + c.codePointAt(0)) >>> 0;
  return n;
};
function look(group, n, cm) {
  const { looks } = LOCALS[group];
  const moods = MOODS.find(([from]) => cm >= from)[1];
  return emoticonUrl({
    ...looks[n % looks.length],
    mood: moods[n % moods.length],
    leftArm: "none",
    rightArm: "none",
    ...(isBuried(cm) && { brows: "worried" }),
  });
}
export const speech = ({ name, group, cm }, plus) =>
  isBuried(cm)
    ? HELP[hash(name) % HELP.length]
    : LOCALS[group].say[plus ? 2 : cm >= 10 ? 1 : 0];

// 도처럼 큰 지역은 정해 둔 자리에 세우고, 그 안에서 가장 깊은 곳의 값을 듭니다.
const GROUPS = {
  수도권: [37.5, 126.95],
  강원: [37.85, 128.4],
  충북: [36.8, 127.75],
  충남: [36.6, 126.45],
  전북: [35.68, 127.2],
  전남: [34.8, 126.55],
  경북: [36.5, 129.1],
  경남: [35.3, 128.6],
  제주: [33.3, 126.55],
  울릉: [37.5, 130.86],
};
export function groupSpots(regions, field) {
  const best = new Map();
  for (const { properties: p } of regions) {
    const cm = field(p.lat, p.lng);
    if (cm != null && !(best.get(p.group) >= cm)) best.set(p.group, cm);
  }
  return [...best].map(([name, cm]) => ({
    name,
    group: name,
    note: name === "울릉" ? "" : " 최대",
    cm,
    lat: GROUPS[name][0],
    lng: GROUPS[name][1],
  }));
}

// 눈이 깊은 곳부터 세우고, 이미 선 눈사람과 겹치는 자리는 비워 둡니다.
export function pickSpots(
  spots,
  place,
  { width, height, view, covers = [], limit = 60 },
) {
  const chosen = [];
  const order = spots
    .filter((s) => s.cm != null && Math.round(s.cm) >= 1)
    .sort(
      (a, b) =>
        Math.round(b.cm) - Math.round(a.cm) || hash(a.name) - hash(b.name),
    );
  for (const spot of order) {
    if (chosen.length >= limit) break;
    const { x, y } = place(spot);
    if (
      x < 0 ||
      y < height * 0.8 ||
      x > view.width ||
      y > view.height + height / 2
    )
      continue;
    // 단추나 설명 상자에 가려질 자리도 비워 둡니다.
    if (
      covers.some(
        (c) =>
          x + width / 2 > c.left &&
          x - width / 2 < c.right &&
          y > c.top &&
          y - height < c.bottom,
      )
    )
      continue;
    if (
      chosen.some(
        (c) => Math.abs(c.x - x) < width && Math.abs(c.y - y) < height,
      )
    )
      continue;
    // 같은 지역에서 가까이 선 눈사람과 다른 모습을 고릅니다.
    const count = LOCALS[spot.group].looks.length,
      near = chosen
        .filter((c) => c.group === spot.group)
        .map((c) => [Math.hypot(c.x - x, c.y - y), c.look])
        .sort((a, b) => a[0] - b[0])
        .slice(0, count - 1)
        .map(([, n]) => n);
    let n = hash(spot.name) % count;
    for (let i = 0; i < count && near.includes(n); i++) n = (n + 1) % count;
    chosen.push({ ...spot, x, y, look: n });
  }
  return chosen;
}

export function crewElement(spot, { plus, size, zoom }) {
  const el = document.createElement("button");
  el.type = "button";
  const buried = isBuried(spot.cm);
  el.className = `snow-holder ${size}${buried ? " buried" : ""}`;
  const cm = (plus ? "+" : "") + Math.round(spot.cm) + "cm",
    { icons } = LOCALS[spot.group],
    seed = hash(spot.name);
  el.setAttribute(
    "aria-label",
    `${spot.name}${spot.note ?? ""} ${cm}${buried ? ", 눈에 파묻힘" : ""}${zoom ? ", 확대하기" : ""}`,
  );
  el.style.setProperty("--mitten", MITTENS[seed % MITTENS.length]);
  const make = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const picture = (src, className) => {
    const img = make("img", "", className);
    img.src = src;
    img.alt = "";
    return img;
  };
  const board = make("span", "", "board"),
    name = make("small", spot.name);
  if (spot.note) name.append(make("i", spot.note));
  board.append(
    name,
    make("b", cm),
    picture(
      iconOf(icons[size === "far" ? 0 : seed % icons.length]),
      "souvenir",
    ),
  );
  const bubble = make("em", speech(spot, plus));
  bubble.setAttribute("aria-hidden", "true");
  el.append(
    picture(look(spot.group, spot.look, spot.cm), "holder"),
    ...(buried ? [picture(DRIFT, "drift")] : []),
    board,
    bubble,
  );
  if (zoom)
    el.onclick = (e) => {
      e.stopPropagation();
      zoom();
    };
  else el.tabIndex = -1;
  return el;
}
