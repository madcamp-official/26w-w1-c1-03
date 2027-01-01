import React from "react";
import { Fir, Snowman } from "./Art";

function House({ x, y, s = 1, wall, roof }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M26 -88V-116H42V-76Z" fill={roof} />
      <path d="M22 -112Q34 -124 46 -112V-106H22Z" fill="#fff" />
      <path d="M-50 0V-52L0 -96L50 -52V0Z" fill={wall} />
      <path d="M0 -96L50 -52V0H18Z" fill="#0b2a35" opacity=".16" />
      <path
        d="M-62 -46Q-64 -56 -54 -64L-8 -106Q0 -113 8 -106L54 -64Q64 -56 62 -46Q50 -40 42 -48L0 -84L-42 -48Q-50 -40 -62 -46Z"
        fill="#fff"
      />
      <rect x="-34" y="-42" width="24" height="24" rx="3" fill="#ffd66b" />
      <path d="M-22 -42V-18M-34 -30H-10" stroke={wall} strokeWidth="3" />
      <path d="M8 0V-28Q20 -42 32 -28V0Z" fill={roof} />
    </g>
  );
}

const bulbs = ["#ffd66b", "#e0475a", "#fff4cf", "#3fa37f"];

// 첫 화면의 눈사람 마을. 하늘은 CSS가 칠하고, 맨 아래 눈밭은 페이지 배경과 이어집니다.
export default function Scene() {
  return (
    <svg className="scene" viewBox="0 0 1440 560" aria-hidden="true">
      <circle cx="1240" cy="112" r="46" fill="#fff1c9" />
      <circle cx="1240" cy="112" r="74" fill="#fff1c9" opacity=".14" />
      <path
        d="M0 400Q130 300 220 318Q300 334 380 376Q520 236 640 250Q730 262 820 344Q960 214 1080 226Q1200 240 1280 330Q1370 282 1440 296V560H0Z"
        fill="#5b97a3"
      />
      <path
        d="M540 288Q590 246 640 250Q690 256 736 288Q700 282 676 296Q650 276 620 294Q580 278 540 288ZM968 266Q1024 222 1080 226Q1140 231 1190 264Q1150 262 1126 276Q1090 254 1056 276Q1010 258 968 266Z"
        fill="#eef7f6"
      />
      <path d="M0 436Q200 366 420 410T860 392T1440 378V560H0Z" fill="#2c6f74" />
      {[
        [330, 424, 0.5],
        [378, 430, 0.66],
        [462, 440, 0.54],
        [514, 440, 0.78],
        [800, 432, 0.78],
        [1146, 424, 0.9],
        [1346, 430, 0.86],
        [1408, 436, 1.1],
      ].map(([x, y, s]) => (
        <Fir key={x} x={x} y={y} s={s} fill="#1f5a57" />
      ))}
      <path
        d="M0 452Q240 396 520 430T1000 424T1440 418V560H0Z"
        fill="#d3e7ea"
      />
      <House x={640} y={440} s={0.92} wall="#a72a3d" roof="#6d1c2c" />
      <House x={736} y={446} s={0.7} wall="#e9b27c" roof="#8a4b3a" />
      <path
        d="M566 440V226Q1000 340 1440 196"
        fill="none"
        stroke="#16404a"
        strokeWidth="4"
      />
      {Array.from({ length: 19 }, (_, n) => {
        const t = (n + 0.5) / 19,
          x = 560 + 880 * t,
          y = 226 * (1 - t) ** 2 + 680 * t * (1 - t) + 196 * t * t;
        return (
          <g key={n}>
            <circle
              cx={x}
              cy={y + 11}
              r="15"
              fill={bulbs[n % 4]}
              opacity=".2"
            />
            <ellipse cx={x} cy={y + 11} rx="5" ry="7.5" fill={bulbs[n % 4]} />
          </g>
        );
      })}
      <path
        d="M0 500Q220 440 520 478T1060 470T1440 462V560H0Z"
        className="ground"
      />
      {[
        [4, 892, 506, 0.7],
        [0, 1066, 530, 1.06],
        [3, 1262, 512, 0.84],
      ].map(([i, x, y, s]) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={104 * s} ry={12 * s} fill="#c3dbe1" />
          <g transform={`translate(${x - 240 * s} ${y - 290 * s}) scale(${s})`}>
            <Snowman i={i} id={"hero" + i} />
          </g>
        </g>
      ))}
    </svg>
  );
}
