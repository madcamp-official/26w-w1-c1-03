import { normalize, renderSnowman } from "../lib/snowmoji.mjs";
import { pinSky } from "./backdrop.mjs";

// 같은 특징은 한 번만 그립니다.
const made = new Map();
function cached(key, draw) {
  if (!made.has(key)) {
    if (made.size > 300) made.clear();
    made.set(
      key,
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(draw()),
    );
  }
  return made.get(key);
}
export const emoticonUrl = (traits) => {
  const f = normalize(traits);
  return cached(JSON.stringify(f), () => renderSnowman(f));
};
const FULL = 'viewBox="-15 -15 430 430"';
// 고르기 화면의 작은 그림. 얼굴 부품은 얼굴만 크게 보여 줍니다.
export const emoticonThumb = (traits, face) => {
  const f = normalize(traits);
  return cached((face ? "face" : "full") + JSON.stringify(f), () =>
    renderSnowman(f).replace(
      FULL,
      !face
        ? FULL
        : f.kind === "duck"
          ? 'viewBox="25 85 210 210"'
          : 'viewBox="90 65 220 220"',
    ),
  );
};
// 지도용 원형 프로필
export const emoticonPin = (traits, color, weather) => {
  const f = normalize(traits);
  const sky = pinSky(weather);
  return cached(color + weather + JSON.stringify(f), () => {
    // 든 물건, 눈오리 꼬리, 거꾸로 선 머리는 옆과 아래까지 보여야 합니다.
    const whole =
      f.held !== "none" || f.kind === "duck" || f.pose === "headstand";
    const view =
      f.count > 1
        ? "-41 -6 482 482"
        : whole
          ? "-15 -15 430 430"
          : "35 5 330 330";
    const body = renderSnowman(f).replace(
      FULL,
      `x="10" y="10" width="108" height="108" viewBox="${view}"`,
    );
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><clipPath id="round"><circle cx="64" cy="64" r="56"/></clipPath><circle cx="64" cy="64" r="62" fill="#fff"/><circle cx="64" cy="64" r="56" fill="${sky?.color ?? color}"/><g clip-path="url(#round)">${sky?.art ?? ""}${body}</g></svg>`;
  });
};
