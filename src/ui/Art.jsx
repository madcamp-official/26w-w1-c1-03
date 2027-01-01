import React from "react";
import { cardSky, skyName } from "./backdrop.mjs";
import { emoticonPin, emoticonUrl } from "./emoticon.mjs";

const palettes = [
  // 하늘, 언덕, 나무
  ["#a9d3dc", "#86b9c2", "#4f8f86"],
  ["#cfc7e6", "#aea5d0", "#7d78a8"],
  ["#b5dccb", "#8fc3ad", "#4f8a6d"],
  ["#f6c9b4", "#e3a594", "#a8646b"],
  ["#8fb0c9", "#6d93b0", "#3f6682"],
  ["#c9e3ee", "#a0c9d8", "#5f9bb0"],
];
// 예시 눈사람마다 다른 평소 표정
const moods = ["hello", "blank", "joy", "sulk", "love", "shock"];

// 녹는 중이거나 사라진 눈사람은 상태가 표정보다 먼저입니다.
export function mood(i = 0, status) {
  if (status === "녹는 중") return "melting";
  if (status === "사라짐") return "gone";
  return moods[i];
}
export const characterUrl = (name, text) =>
  "/character/" + name + (text ? "-text" : "") + ".svg";

// 올린 사진의 캐릭터를 담은 지도 핀
export const traitsPin = (p, weather) =>
  emoticonPin(p.traits, palettes[p.id % palettes.length][0], weather);

// SVG 안에 눈사람을 세웁니다. (x, y)는 발밑 가운데, size는 그림 칸의 크기입니다.
export function Character({ name, src, x, y, size, text, className }) {
  return (
    <image
      className={className}
      href={src || characterUrl(name, text)}
      x={x - size / 2}
      y={y - size * 0.9}
      width={size}
      height={size}
    />
  );
}

// 눈을 얹은 둥근 전나무. 밑동이 (0, 0)에 놓입니다.
export function Fir({ x, y, s = 1, fill }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 4V-14H5V4Z" fill="#5d4440" />
      <path
        d="M0 -150Q-12 -118 -32 -98Q-26 -94 -19 -95Q-30 -68 -50 -52Q-42 -47 -31 -48Q-42 -24 -62 -8Q0 10 62 -8Q42 -24 31 -48Q42 -47 50 -52Q30 -68 19 -95Q26 -94 32 -98Q12 -118 0 -150Z"
        fill={fill}
      />
      <path
        d="M0 -150Q-12 -118 -32 -98Q-20 -101 -12 -108Q-4 -100 4 -108Q14 -99 32 -98Q12 -118 0 -150ZM-21 -89Q-32 -66 -50 -52Q-34 -54 -24 -64Q-12 -52 0 -63Q13 -52 24 -64Q34 -54 50 -52Q32 -66 21 -89Q11 -80 0 -87Q-11 -80 -21 -89Z"
        fill="#fff"
      />
    </g>
  );
}

// weather를 알면 날씨 배경을, 모르면 기본 배경을 그립니다.
export default function Art({
  i = 0,
  n = i,
  status,
  text,
  traits,
  label = "예시 눈사람 일러스트",
  weather,
}) {
  const now = cardSky(weather, +n, text);
  const [sky, hill, tree] = now
    ? [now.sky, now.hill, now.tree]
    : palettes[i % palettes.length];
  return (
    <svg
      viewBox="0 0 480 320"
      width="100%"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={now ? label + ", 지금 날씨 " + skyName(weather) : label}
    >
      <rect width="480" height="320" fill={sky} />
      {now && <g dangerouslySetInnerHTML={{ __html: now.behind }} />}
      <path d="M-10 214Q70 150 170 190T350 176T490 196V330H-10" fill={hill} />
      {[20, 74, 410, 462].map((x, j) => (
        <Fir
          key={x}
          x={x}
          y={246}
          s={0.5 + (((j + i) * 37) % 45) / 100}
          fill={tree}
        />
      ))}
      <path
        d="M-10 246Q110 226 236 244T490 238V330H-10"
        fill={now?.ground ?? "#f6fbfb"}
      />
      {now?.front && <g dangerouslySetInnerHTML={{ __html: now.front }} />}
      {!now &&
        Array.from({ length: 22 }, (_, k) => (
          <circle
            key={k}
            cx={(k * 137) % 480}
            cy={(k * k * 31) % 220}
            r={(k % 3) + 1.5}
            fill="white"
            opacity=".85"
          />
        ))}
      <Character
        src={traits && emoticonUrl(traits)}
        name={traits ? null : mood(i, status)}
        // 모자가 왼쪽 위 상태 표시에 가리지 않도록 조금 비켜 세웁니다.
        x={traits ? 262 : 240}
        y={286}
        size={312}
        text={text}
      />
    </svg>
  );
}
