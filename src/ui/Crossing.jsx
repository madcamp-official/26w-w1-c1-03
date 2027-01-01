import React from "react";
import { Logo } from "./Photo";

// 계절이 바뀌는 시간(ms). summer.css의 crossing 애니메이션 길이와 같아야 합니다.
export const COVER = 460;
export const REVEAL = 620;

export const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// 덮여 있는 동안 다음 계절의 첫 그림을 미리 받아 둡니다.
export function warm(next) {
  const sand = next === "summer";
  [
    sand ? "/sand/logo.svg" : "/logo.svg",
    ...["hello", "joy", "love"].map((name) =>
      sand ? `/sand/${name}.svg` : `/character/${name}.svg`,
    ),
  ].forEach((src) => {
    new Image().src = src;
  });
}

// 여름은 파도가 밀려왔다 빠지고, 겨울은 눈이 내려와 쓸고 지나갑니다.
// 로고는 제자리에서 뒤집히며 다음 로고로 바뀝니다.
export default function Crossing({ next, leaving, box }) {
  return (
    <div
      className={`crossing to-${next}` + (leaving ? " leaving" : "")}
      aria-hidden="true"
    >
      <i className="crossing-back" />
      <i className="crossing-front" />
      <span
        className="logo crossing-logo"
        style={{ left: box.left, top: box.top, height: box.height }}
      >
        <Logo />
      </span>
    </div>
  );
}
