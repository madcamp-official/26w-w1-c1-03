import React, { memo } from "react";
import { cardSky, skyName } from "./backdrop.mjs";
import { emoticonPin, emoticonUrl } from "./emoticon.mjs";
import { noseSvg } from "../lib/noses.mjs";
import { summer } from "./season";
import { Wave } from "./Sand";

const palettes = [
  // [파스텔 배경, 눈 언덕 포인트, 흩날리는 도트]
  ["#d7edf2", "#f5fbff", "#ffffff"],
  ["#e8e2f5", "#faf8ff", "#ffffff"],
  ["#d7efe4", "#f5fcf8", "#ffffff"],
  ["#fde4d6", "#fff9f5", "#ffffff"],
  ["#d8e5f2", "#f5f9fd", "#ffffff"],
  ["#fff1cc", "#fffdf5", "#ffffff"],
];
// 예시 눈사람마다 다른 평소 표정
const moods = ["hello", "blank", "joy", "sulk", "love", "shock"];

// 녹는 중이거나 사라진 눈사람은 상태가 표정보다 먼저입니다.
// 모래성은 작성자가 고른 표정(face)이 예시 순서보다 먼저입니다.
export function mood(i = 0, status, face) {
  if (status === "녹는 중") return "melting";
  if (status === "사라짐") return "gone";
  return moods.includes(face) ? face : moods[i];
}
export const characterUrl = (name, text) =>
  summer()
    ? "/sand/" + name + ".svg"
    : "/character/" + name + (text ? "-text" : "") + ".svg";

// 올린 사진의 캐릭터를 담은 지도 핀
export const traitsPin = (p, weather) =>
  emoticonPin(p.traits, palettes[p.id % palettes.length][0], weather);

// SVG 안에 눈사람을 세웁니다. (x, y)는 발밑 가운데, size는 그림 칸의 크기입니다.
// 모래성은 그림에 코가 없어서, 고른 코(없으면 조약돌)를 그 위에 얹습니다.
export function Character({ name, nose, src, x, y, size, text, className }) {
  const left = x - size / 2,
    top = y - size * 0.9,
    k = size / 470;
  const body = (
    <image
      className={className}
      href={src || characterUrl(name, text)}
      x={left}
      y={top}
      width={size}
      height={size}
    />
  );
  if (src || !summer()) return body;
  return (
    <g className={className}>
      {React.cloneElement(body, { className: undefined })}
      <g
        transform={`translate(${left + 20 * k} ${top + 60 * k}) scale(${k})`}
        dangerouslySetInnerHTML={{ __html: noseSvg(name, nose) }}
      />
    </g>
  );
}

// 호환성을 위해 유지되는 전나무 조각
export function Fir({ x, y, s = 1, fill }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 4V-14H5V4Z" fill="#5d4440" />
      <path
        d="M0 -150Q-12 -118 -32 -98Q-26 -94 -19 -95Q-30 -68 -50 -52Q-42 -47 -31 -48Q-42 -24 -62 -8Q0 10 62 -8Q42 -24 31 -48Q42 -47 50 -52Q30 -68 19 -95Q26 -94 32 -98Q12 -118 0 -150Z"
        fill={fill}
      />
    </g>
  );
}

// weather를 알면 날씨 배경을, 모르면 기본 배경을 그립니다.
const Art = memo(function Art({
  i = 0,
  n = i,
  status,
  text,
  traits,
  face,
  nose,
  label = summer() ? "예시 모래성 일러스트" : "예시 눈사람 일러스트",
  weather,
}) {
  const now = cardSky(weather, +n, text);
  const [sky, snow, dot] = palettes[i % palettes.length];
  const beach = summer(),
    night = weather?.endsWith("-night");
  return (
    <svg
      viewBox="0 0 480 320"
      width="100%"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={now ? label + ", 지금 날씨 " + skyName(weather) : label}
    >
      <rect
        width="480"
        height="320"
        fill={now?.sky ?? (beach ? "#9fe4ee" : sky)}
      />
      {now && <g dangerouslySetInnerHTML={{ __html: now.behind }} />}
      {!now &&
        !beach &&
        Array.from({ length: 14 }, (_, k) => (
          <circle
            key={k}
            cx={((k * 97 + i * 29) % 440) + 20}
            cy={((k * 61 + i * 19) % 190) + 20}
            r={k % 3 === 0 ? 5 : 3.2}
            fill={dot}
            opacity={k % 2 === 0 ? "0.85" : "0.55"}
          />
        ))}
      {beach && (
        <Wave
          x={-20 - (n % 4) * 9}
          y={182}
          widths={[88, 70, 96, 76, 90, 72, 84]}
          bottom={332}
          fill={night ? "#1f86b3" : "#35b4d6"}
          a={7}
        />
      )}
      <path
        d="M-12 248 Q120 222 240 242 T492 238 V332 H-12 Z"
        fill={beach ? (night ? "#dcc48f" : "#fbe6b0") : (now?.ground ?? snow)}
        stroke="#1b1a1c"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {now?.front && <g dangerouslySetInnerHTML={{ __html: now.front }} />}
      <ellipse
        cx={traits ? 260 : 240}
        cy="284"
        rx="68"
        ry="10"
        fill="#1b1a1c"
        opacity="0.08"
      />
      <Character
        src={traits && emoticonUrl(traits)}
        name={traits ? null : mood(i, status, face)}
        nose={nose}
        // 모자가 왼쪽 위 상태 표시에 가리지 않도록 조금 비켜 세웁니다.
        x={traits ? 260 : 240}
        y={292}
        size={308}
        text={text}
      />
    </svg>
  );
});

export default Art;
