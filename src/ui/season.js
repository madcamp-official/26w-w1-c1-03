// 한 앱 안의 두 계절. 화면은 계절이 바뀔 때 통째로 다시 그려지므로
// 어디서든 summer()와 say()로 지금 계절을 읽으면 됩니다.
let current = "winter";
const NAMES = { winter: "Snowlog", summer: "Sandlog" };
const FAVICONS = {
  winter: "/favicon-snow.png",
  summer: "/favicon-sand.png",
};

export const season = () => current;
export const summer = () => current === "summer";
export const brand = () => NAMES[current];

export function firstSeason(post) {
  if (post) return post;
  try {
    return localStorage.getItem("season") === "summer" ? "summer" : "winter";
  } catch {
    return "winter";
  }
}
export function applySeason(next, title) {
  current = next;
  document.documentElement.dataset.season = next;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", next === "summer" ? "#ffffff" : "#fffbf2");
  if (title || Object.values(NAMES).includes(document.title))
    document.title = NAMES[next];
  const iconHref = FAVICONS[next] || FAVICONS.winter;
  document
    .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
    .forEach((link) => {
      link.setAttribute("href", iconHref);
      link.setAttribute("type", "image/png");
      link.removeAttribute("sizes");
    });
  try {
    localStorage.setItem("season", next);
  } catch {
    // 저장하지 못하면 이번 화면에서만 기억합니다.
  }
}
// 목록과 내 기록은 계절별로 따로 묻습니다.
export const seasonal = (path) =>
  summer() ? path + (path.includes("?") ? "&" : "?") + "season=summer" : path;

const WORDS = [
  ["생존 중", "버티는 중"],
  ["녹는 중", "무너지는 중"],
  ["녹는 시각", "무너지는 시각"],
  ["사라짐", "파도가 데려감"],
  ["눈사람", "모래성"],
  ["겨울", "여름"],
  ["Snowlog", "Sandlog"],
];
// 겨울 문구를 여름 말로 바꿉니다. 사람이 쓴 이름과 글에는 쓰지 않습니다.
export const say = (text) =>
  summer() && typeof text === "string"
    ? WORDS.reduce((t, [a, b]) => t.replaceAll(a, b), text)
    : text;
