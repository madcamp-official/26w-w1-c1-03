// 날씨별 배경입니다. 피드 카드와 지도 아이콘이 같은 색과 모양을 씁니다.
// 날씨가 같아도 카드마다 조금씩 다르도록 하늘색을 여러 개 둡니다.
const SKIES = {
  clear: {
    name: "맑음",
    skies: ["#7cc8ee", "#8ed0ea", "#6fbfe6"],
    hill: "#a5dcec",
    tree: "#3f9277",
    ground: "#fdfefe",
  },
  "clear-night": {
    name: "맑은 밤",
    skies: ["#22406e", "#2b3a70", "#1d4a6b"],
    hill: "#3d6189",
    tree: "#1f5560",
    ground: "#cfdcec",
  },
  cloud: {
    name: "흐림",
    skies: ["#b3c3cd", "#bcc6d2", "#aabfc8"],
    hill: "#93a9b5",
    tree: "#577f7f",
    ground: "#eef3f5",
  },
  "cloud-night": {
    name: "흐린 밤",
    skies: ["#3c4e66", "#434d69", "#36525f"],
    hill: "#50657c",
    tree: "#2b5058",
    ground: "#c3cedb",
  },
  rain: {
    name: "비",
    skies: ["#7f9bb0", "#8697b2", "#7599a8"],
    hill: "#678398",
    tree: "#3d6c70",
    ground: "#dbe6ec",
  },
  "rain-night": {
    name: "비 오는 밤",
    skies: ["#2f4259", "#34405c", "#2a4754"],
    hill: "#43586e",
    tree: "#254750",
    ground: "#b2c0cf",
  },
  snow: {
    name: "눈",
    skies: ["#a9c9dd", "#b4c6e0", "#a2cdd6"],
    hill: "#8fb3ca",
    tree: "#568f8c",
    ground: "#ffffff",
  },
  "snow-night": {
    name: "눈 오는 밤",
    skies: ["#34517a", "#3d4c7c", "#2f5a75"],
    hill: "#4e6e94",
    tree: "#2c5d68",
    ground: "#dbe6f2",
  },
  fog: {
    name: "안개",
    skies: ["#d3dcdf", "#d8dbe2", "#cfdedb"],
    hill: "#bccacf",
    tree: "#8fa9a8",
    ground: "#f2f5f6",
  },
  "fog-night": {
    name: "안개 낀 밤",
    skies: ["#56677a", "#5c667c", "#516b75"],
    hill: "#697b8c",
    tree: "#48656d",
    ground: "#c6d0da",
  },
  storm: {
    name: "천둥번개",
    skies: ["#56627c", "#5d5f7e", "#4e687b"],
    hill: "#465770",
    tree: "#2f5560",
    ground: "#c8d3de",
  },
  "storm-night": {
    name: "천둥번개 치는 밤",
    skies: ["#272f4b", "#2e2d4d", "#23374b"],
    hill: "#38445f",
    tree: "#1f3f4b",
    ground: "#a4b2c5",
  },
};
const range = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join("");

const cloud = (x, y, s, fill) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M-52 16C-76 16-76-14-52-14C-50-38-18-44-6-28C8-46 42-36 40-12C66-14 68 16 44 16Z"/>`;
const sun = (x, y, r) =>
  `<g fill="none" stroke="#ffc933" stroke-width="${r * 0.2}" stroke-linecap="round">${range(
    10,
    (k) => {
      const a = (k / 10) * Math.PI * 2,
        [c, s] = [Math.cos(a), Math.sin(a)].map((v) => v * r);
      return `<path d="M${(x + c * 1.4).toFixed(1)} ${(y + s * 1.4).toFixed(1)}L${(x + c * 1.75).toFixed(1)} ${(y + s * 1.75).toFixed(1)}"/>`;
    },
  )}</g><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd95a"/>`;
const moon = (x, y, r) =>
  `<path fill="#ffe9a6" d="M${x + r * 0.3} ${y - r}A${r} ${r} 0 1 0 ${x + r} ${y + r * 0.3}A${r * 0.8} ${r * 0.8} 0 0 1 ${x + r * 0.3} ${y - r}"/>`;
const stars = (w, h, n) =>
  `<g fill="#fff3c4">${range(n, (k) => `<circle cx="${(k * 97 + 23) % w}" cy="${(k * k * 29 + 11) % h}" r="${((k % 3) + 1.6) * (w / 480) ** 0.5}"/>`)}</g>`;
const drops = (w, h, n, l) =>
  `<g stroke="#e3f3fc" stroke-width="${l / 6}" stroke-linecap="round" opacity=".85">${range(
    n,
    (k) => {
      const x = (k * 89 + 17) % w,
        y = (k * k * 23 + k * 31) % h;
      return `<path d="M${x} ${y}l${-l * 0.3} ${l}"/>`;
    },
  )}</g>`;
const flakes = (w, h, n, r) =>
  `<g fill="#fff">${range(n, (k) => `<circle cx="${(k * 137) % w}" cy="${(k * k * 31 + k * 7) % h}" r="${((k % 3) * 0.45 + 1) * r}"/>`)}</g>`;
const bolt = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="#ffd95a" d="M6 0L-16 34H-2L-12 64L20 24H5L18 0Z"/>`;
const haze = (w, ys, t) =>
  `<g stroke="#fff" stroke-width="${t}" stroke-linecap="round" opacity=".55">${ys.map((y, k) => `<path d="M${k % 2 ? w * 0.22 : -t} ${y}H${k % 2 ? w + t : w * 0.72}"/>`).join("")}</g>`;

const split = (sky) => [sky.split("-")[0], sky.endsWith("-night")];
export const skyName = (sky) => SKIES[sky]?.name ?? "";

// 480×320 카드. 모르는 날씨면 null입니다. left: 오른쪽 위를 비워야 할 때
export function cardSky(sky, i = 0, left = false) {
  const s = SKIES[sky];
  if (!s) return null;
  const [kind, night] = split(sky),
    // 왼쪽 위는 상태 표시가 있어 해와 달은 오른쪽에, 카드마다 조금씩 다른 높이에 둡니다.
    x = left ? 74 : 408,
    y = left ? 132 : 78 + (i % 4) * 9,
    other = 480 - x,
    dim = night ? "#71839b" : "#fff",
    dark = night ? "#56657e" : kind === "storm" ? "#8790a6" : "#dbe5ec";
  return {
    ...s,
    sky: s.skies[i % s.skies.length],
    behind: {
      clear: night
        ? stars(480, 190, 26) + moon(x, y, 30)
        : sun(x, y, 32) + cloud(other, 120, 0.62, "#fff"),
      cloud:
        cloud(x, 84, 1.15, dim) +
        cloud(other, 122, 0.95, dark) +
        cloud(240, 46, 0.9, dark),
      rain:
        cloud(x, 74, 1.15, dark) +
        cloud(other, 100, 1, dark) +
        cloud(240, 40, 1, dark),
      storm:
        bolt(x, 92, 1.25) +
        cloud(x, 74, 1.2, dark) +
        cloud(other, 96, 1.05, dark) +
        cloud(240, 40, 1, dark),
      snow: cloud(x, 74, 1, dark) + cloud(other, 104, 0.8, dark),
      fog: "",
    }[kind],
    front: {
      rain: drops(480, 290, 58, 20),
      storm: drops(480, 290, 58, 20),
      snow: flakes(480, 300, 46, 3.6),
      fog: haze(480, [96, 138, 186, 226], 18),
    }[kind],
  };
}

// 지름 112의 지도 아이콘(가운데 64, 64). 얼굴에 가리지 않게 위쪽 양옆에 그립니다.
export function pinSky(sky) {
  const s = SKIES[sky];
  if (!s) return null;
  const [kind, night] = split(sky),
    pale = night ? "#71839b" : "#fff";
  return {
    color: s.skies[0],
    art: {
      clear: night ? stars(128, 90, 16) + moon(27, 38, 9) : sun(29, 37, 10),
      cloud: cloud(26, 42, 0.32, pale) + cloud(100, 50, 0.3, pale),
      rain:
        cloud(28, 34, 0.32, pale) +
        cloud(98, 38, 0.3, pale) +
        drops(128, 122, 26, 10),
      storm:
        bolt(27, 38, 0.42) +
        cloud(28, 34, 0.32, pale) +
        cloud(98, 38, 0.3, pale) +
        drops(128, 122, 18, 10),
      snow: flakes(128, 122, 26, 1.9),
      fog: haze(128, [36, 56, 78], 7),
    }[kind],
  };
}
