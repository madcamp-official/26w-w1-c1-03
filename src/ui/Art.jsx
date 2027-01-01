import { palettes, referenceFigure } from "../lib/references.mjs";
import React from "react";
export default function Art({ i = 0 }) {
  const [sky, tree] = palettes[i];
  return (
    <svg
      viewBox="0 0 480 320"
      width="100%"
      role="img"
      aria-label="예시 눈사람 일러스트"
    >
      <defs>
        <linearGradient id={"s" + i} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <radialGradient id={"b" + i} cx=".35" cy=".3" r=".7">
          <stop stopColor="white" />
          <stop offset=".7" stopColor="#f8fcff" />
          <stop offset="1" stopColor="#c4def6" />
        </radialGradient>
      </defs>
      <rect width="480" height="320" fill={"url(#s" + i + ")"} />
      <circle cx={i % 2 ? 94 : 384} cy="76" r="37" fill="#fffbdf" />
      <path
        d="M0 178L100 97L186 164L326 100L480 175V320H0"
        fill={tree}
        opacity=".24"
      />
      {[18, 70, 130, 330, 399, 470].map((x, j) => (
        <g
          key={x}
          transform={
            "translate(" +
            x +
            " 246) scale(" +
            (0.5 + (((j + i) * 37) % 75) / 100) +
            ")"
          }
        >
          <path
            d="M0 -155L-36 -94H-22L-51 -48H-32L-62 0H62L32 -48H51L22 -94H36Z"
            fill={tree}
          />
          <path
            d="M0 -155L-36 -94L0 -108L36 -94ZM-22 -94L-51 -48L0 -66L51 -48L22 -94L0 -81Z"
            fill="#fff"
            opacity=".88"
          />
        </g>
      ))}
      <path d="M0 220Q76 201 213 232T480 210V320H0" fill="#f0f9ff" />
      <ellipse cx="239" cy="287" rx="123" ry="15" fill="#cee5f7" />
      {/* Static artwork, built exclusively from the six bundled references. */}
      <g dangerouslySetInnerHTML={{ __html: referenceFigure(i) }} />
      {Array.from({ length: 46 }, (_, n) => (
        <circle
          key={n}
          cx={(n * 137) % 480}
          cy={(n * n * 31) % 304}
          r={(n % 4) + 1}
          fill="white"
          opacity=".8"
        />
      ))}
    </svg>
  );
}
