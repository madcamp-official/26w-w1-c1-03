import { normalize, renderSnowman } from "../lib/snowmoji.mjs";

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
// 지도용 원형 프로필
export const emoticonPin = (traits, color) => {
  const f = normalize(traits);
  return cached(color + JSON.stringify(f), () => {
    const body = renderSnowman(f).replace(
      'viewBox="-15 -15 430 430"',
      'x="10" y="10" width="108" height="108" viewBox="35 5 330 330"',
    );
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><clipPath id="round"><circle cx="64" cy="64" r="56"/></clipPath><circle cx="64" cy="64" r="62" fill="#fff"/><circle cx="64" cy="64" r="56" fill="${color}"/><g clip-path="url(#round)">${body}</g></svg>`;
  });
};
