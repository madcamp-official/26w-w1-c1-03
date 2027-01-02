import { emoticonUrl } from "./emoticon.mjs";
import {
  BRR,
  DRIFT,
  grip,
  HELP,
  iconOf,
  LOCALS,
  PLANKS,
} from "./snowLocals.mjs";

// 눈 지도에서 나무 표지판을 들고 서 있는 눈사람들. 차림과 소품은 지역마다 다릅니다.
// 한복을 입은 눈사람은 소매도 같은 색입니다.
const SLEEVES = { pink: "#f3a4b1", blue: "#5b9fdc" };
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
function look({ group, look: n, cm, air }) {
  const { looks } = LOCALS[group];
  const moods = MOODS.find(([from]) => cm >= from)[1];
  return emoticonUrl({
    ...looks[n % looks.length],
    mood: moods[n % moods.length],
    scarfSide: "left",
    leftArm: "none",
    rightArm: "none",
    // 몹시 추우면 이를 딱딱 부딪칩니다.
    ...(shiver(air) > 2 && { mood: "calm", mouth: "teeth", brows: "worried" }),
    ...(isBuried(cm) && {
      mood: moods[n % moods.length],
      mouth: undefined,
      brows: "worried",
    }),
  });
}
// 표지판 글: [얼마나, 왔어요]. 눈 깊이는 네 단계로만 말합니다(5cm는 대설주의보 기준).
const STEPS = [5, 10, BURIED];
export function phrase({ group, cm }, later) {
  const { amount, came, coming } = LOCALS[group];
  const step = STEPS.filter((from) => Math.round(cm) >= from).length;
  return [amount[step], later ? coming : came];
}
// 추울수록 더 떱니다: 영하, 영하 5도, 한파주의보(-12도)와 한파경보(-15도) 기준.
const COLD = [0, -5, -12, -15];
export const shiver = (air) =>
  air == null ? 0 : COLD.filter((from) => Math.round(air) <= from).length;
const help = (name) => HELP[hash(name) % HELP.length];

// 도처럼 큰 지역은 정해 둔 자리에 세우고, 그 안에서 눈이 가장 깊은 곳을 말합니다.
const GROUPS = {
  수도권: [37.55, 126.6],
  강원: [37.75, 128.3],
  충북: [36.7, 127.65],
  충남: [36.55, 126.05],
  전북: [35.68, 126.9],
  전남: [34.6, 126.45],
  경북: [36.5, 129.35],
  경남: [35.35, 128.65],
  제주: [33.25, 126.55],
  울릉: [37.25, 130.86],
};
export function groupSpots(regions, field, chill) {
  const best = new Map();
  for (const { properties: p } of regions) {
    const cm = field(p.lat, p.lng);
    if (cm != null && !(best.get(p.group)?.cm >= cm))
      best.set(p.group, { cm, air: chill?.(p.lat, p.lng) ?? null });
  }
  return [...best].map(([name, value]) => ({
    name,
    group: name,
    ...value,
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

export function crewElement(spot, { later, size, zoom }) {
  const el = document.createElement("button");
  el.type = "button";
  const buried = isBuried(spot.cm);
  el.className = `snow-holder ${size}${buried ? " buried" : ""}`;
  const [amount, ending] = phrase(spot, later),
    { icons } = LOCALS[spot.group],
    seed = hash(spot.name);
  el.setAttribute(
    "aria-label",
    `${spot.name}, 눈이 ${amount} ${ending}${buried ? ", 눈에 파묻힘" : ""}${zoom ? ", 확대하기" : ""}`,
  );
  const shake = shiver(spot.air),
    mitten = MITTENS[seed % MITTENS.length],
    { outfit, outfitColor } = LOCALS[spot.group].looks[spot.look],
    sleeve = outfit ? SLEEVES[outfitColor] : undefined;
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
    words = make("b", amount),
    picket = make("span", "", "picket");
  words.append(make("i", " " + ending));
  board.style.backgroundImage = `url("${PLANKS}")`;
  board.append(make("small", spot.name), words);
  picket.append(picture(grip(mitten, sleeve), "grip"), board);
  el.append(
    picture(look(spot), "holder"),
    ...(shake ? [picture(BRR[shake - 1], "brr")] : []),
    picket,
    ...(buried ? [picture(DRIFT, "drift")] : []),
    picture(
      iconOf(icons[size === "far" ? 0 : seed % icons.length]),
      "souvenir",
    ),
  );
  // 표지판에 할 말이 적혀 있으니 말풍선은 파묻힌 눈사람만 띄웁니다.
  if (buried) {
    const bubble = make("em", help(spot.name));
    bubble.setAttribute("aria-hidden", "true");
    el.append(bubble);
  }
  if (zoom)
    el.onclick = (e) => {
      e.stopPropagation();
      zoom();
    };
  else el.tabIndex = -1;
  return el;
}
