// 모래성의 코. 캐릭터 그림(public/sand)에는 코가 없고, 고른 코를 여기서 얹습니다.
// 등록 화면, 카드, 지도 핀, 서버 검사가 모두 이 목록을 씁니다.
const INK = "#1b1a1c";
const f = (v) => +v.toFixed(1);

// 점들을 부드럽게 잇는 닫힌 도형
function blob(points) {
  const n = points.length,
    at = (i) => points[(i + n) % n];
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + "Z";
}
const shape = (points, fill, w = 6) =>
  `<path d="${blob(points)}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const line = (d, color, w = 3.4) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;

const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 9 : 17.5,
    a = (i * Math.PI) / 5 + 0.15;
  return `${f(r * Math.sin(a))} ${f(-r * Math.cos(a))}`;
}).join("L");
const claw = (d) =>
  line(`M${d * 20} -6L${d * 33} -18`, INK, 7) +
  `<path d="M${d * 32} -18L${d * 27} -35L${d * 35} -43L${d * 39} -33L${d * 49} -39L${d * 48} -23Z" fill="#ff6b5e" stroke="${INK}" stroke-width="6"/>` +
  line(
    `M${d * 20} 4L${d * 36} 9L${d * 40} 18M${d * 18} 12L${d * 30} 20`,
    INK,
    6,
  );

// [이름, 표시, 그림]. 그림은 (0, 0)을 코의 가운데로 둡니다.
export const NOSES = [
  ["none", "없음", ""],
  [
    "bump",
    "모래 뭉치",
    shape(
      [
        [-15, 6],
        [-13, -7],
        [0, -13],
        [13, -7],
        [15, 6],
        [0, 12],
      ],
      "#f3d48d",
    ) + line("M-6 -5Q-4 -7 -1 -7", "#fff6d8"),
  ],
  [
    "pebble",
    "조약돌",
    shape(
      [
        [-17, 2],
        [-10, -9],
        [5, -10],
        [17, -1],
        [11, 9],
        [-8, 10],
      ],
      "#8fb3bd",
    ) + line("M-7 -3Q-3 -5 1 -5", "#e4f3f6"),
  ],
  [
    "clam",
    "조개",
    shape(
      [
        [0, 12],
        [-8, 9],
        [-16, 0],
        [-14, -10],
        [-7, -15],
        [0, -16],
        [7, -15],
        [14, -10],
        [16, 0],
        [8, 9],
      ],
      "#ffb3a7",
      5.4,
    ) + line("M-2 8L-7 -8M0 8V-8M2 8L7 -8", INK, 2.8),
  ],
  [
    "starfish",
    "불가사리",
    `<path d="M${star}Z" fill="#ff8a5c" stroke="${INK}" stroke-width="5.6"/>` +
      `<g fill="#fff"><circle cy="-6" r="1.7"/><circle cx="6" cy="-2" r="1.7"/><circle cx="3.5" cy="5" r="1.7"/><circle cx="-3.5" cy="5" r="1.7"/><circle cx="-6" cy="-2" r="1.7"/></g>`,
  ],
  [
    "melon",
    "수박",
    `<path d="M-17.5 -12H17.5L0 13Z" fill="#ff5f5f" stroke="${INK}" stroke-width="6"/>` +
      line("M-14 -11H14", "#4fae5a", 5) +
      `<g fill="${INK}"><circle cx="-6" cy="-4" r="1.9"/><circle cx="6" cy="-4" r="1.9"/><circle cy="4" r="1.9"/></g>`,
  ],
  [
    "cherry",
    "체리",
    line("M1 -10Q4 -21 13 -24", "#4f8f4a", 4.4) +
      `<circle cy="1" r="12.5" fill="#ef3f4d" stroke="${INK}" stroke-width="6"/>` +
      line("M-5 -3L-2 -6", "#ffc9cc"),
  ],
  [
    "conch",
    "소라",
    shape(
      [
        [-20, 0],
        [-14, -11],
        [0, -11],
        [12, -5],
        [25, 2],
        [12, 8],
        [-2, 11],
        [-15, 9],
      ],
      "#ffe0c2",
    ) + line("M-7 -9L-3 0L-8 8M3 -7L7 0L2 7M12 -3L15 1L12 5", "#d9825c", 3.2),
  ],
  [
    "crab",
    "꽃게",
    `<g transform="translate(0 2) scale(.41)">${claw(-1)}${claw(1)}` +
      shape(
        [
          [-27, 2],
          [-18, -13],
          [0, -17],
          [18, -13],
          [27, 2],
          [16, 15],
          [0, 18],
          [-16, 15],
        ],
        "#ff6b5e",
        8,
      ) +
      `<g fill="${INK}"><circle cx="-8" cy="-3" r="4"/><circle cx="8" cy="-3" r="4"/></g>${line("M-6 7Q0 3 6 7", INK, 4.5)}</g>`,
  ],
];
export const noseOf = (name) =>
  NOSES.some(([n]) => n === name) ? name : "pebble";

// 캐릭터마다 코가 놓이는 자리와 크기. 그림의 viewBox(-20 -50 470 450) 좌표입니다.
export const NOSE_AT = {
  hello: [201, 185, 1],
  joy: [200, 180, 0.85],
  love: [201, 192, 0.85],
  blank: [204, 206, 0.9],
  sulk: [194, 198, 0.85],
  shock: [154, 194, 0.8],
  melting: [192, 224, 0.85],
  gone: [200, 312, 0.9],
};
export function noseSvg(face, name) {
  const [, , art] = NOSES.find(([n]) => n === noseOf(name));
  if (!art || !NOSE_AT[face]) return "";
  const [x, y, k] = NOSE_AT[face];
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-linecap="round" stroke-linejoin="round">${art}</g>`;
}
