import React from "react";
import { Character } from "./Art";
import { Trio } from "./Sand";
import { summer } from "./season";

// 손그림 눈사람 3인방이 빼꼼 모여 있는 스티커 일러스트 무대
export default function Scene() {
  if (summer()) return <Trio />;
  return (
    <svg className="hero-stage" viewBox="0 0 540 280" aria-hidden="true">
      <circle cx="72" cy="46" r="5" fill="#ffffff" opacity="0.9" />
      <circle cx="150" cy="30" r="3.5" fill="#ffffff" opacity="0.75" />
      <circle cx="268" cy="24" r="4.5" fill="#ffffff" opacity="0.85" />
      <circle cx="404" cy="38" r="5.5" fill="#ffffff" opacity="0.9" />
      <circle cx="478" cy="64" r="3.5" fill="#ffffff" opacity="0.8" />
      <circle cx="42" cy="112" r="3.5" fill="#ffffff" opacity="0.7" />
      <circle cx="502" cy="128" r="4" fill="#ffffff" opacity="0.75" />
      <path
        d="M-12 224 Q130 194 270 214 T552 206 V296 H-12 Z"
        fill="#fffbf2"
        stroke="#1b1a1c"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse cx="118" cy="238" rx="48" ry="8" fill="#1b1a1c" opacity="0.08" />
      <ellipse cx="272" cy="246" rx="64" ry="10" fill="#1b1a1c" opacity="0.1" />
      <ellipse cx="424" cy="238" rx="48" ry="8" fill="#1b1a1c" opacity="0.08" />
      <Character name="hello" x={118} y={240} size={202} />
      <Character name="love" x={424} y={240} size={206} />
      <Character className="hop" name="joy" x={272} y={248} size={258} />
    </svg>
  );
}
