// Original illustrated tiles. MapLibre repeats these in world coordinates,
// so decorations follow the landscape while panning and zooming.
const star = (x, y, r) =>
  `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1Q.1 -.1 .8 0 Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1" fill="#fff2b8"/>`;
const fir = (
  x,
  y,
  s,
  c = "#438475",
) => `<g transform="translate(${x} ${y}) scale(${s})">
<ellipse rx="15" ry="4" fill="#89bbbd" opacity=".36"/>
<path d="M0 0V-9" stroke="#876053" stroke-width="4"/>
<path d="M0 -44L-10 -26H-6L-14 -15H-9L-17 -5Q0 1 17 -5L9 -15H14L6 -26H10Z" fill="${c}"/>
<path d="M0 -46L-11 -26Q-5 -25 0 -30Q5 -25 11 -26ZM-6 -25L-14 -15Q-7 -13 0 -19Q6 -13 14 -15L7 -25L10 -19Q3 -20 0 -24Q-4 -20 -10 -19Z" fill="#fffdfa"/>
<path d="M0 -42V-5L15 -6L8 -14L1 -18L9 -15L3 -26L8 -27Z" fill="#176256" opacity=".18"/></g>`;
function land(woods) {
  const trees = [
    [22, 59, 0.72],
    [42, 65, 0.48],
    [168, 39, 0.48],
    [192, 46, 0.76],
    [140, 156, 0.68],
    [157, 151, 0.46],
    [44, 199, 0.55],
    [219, 226, 0.6],
    [235, 219, 0.45],
    [85, 126, 0.36],
  ];
  return `<rect width="256" height="256" fill="${woods ? "#c8e4de" : "#fcf3e7"}"/>
 <path d="M0 95Q40 89 88 72T183 71T256 95V115Q208 79 150 88T0 115Z M0 228Q61 204 134 223T256 228V241Q172 249 116 233T0 241Z" fill="#fff" opacity=".56"/>
 ${
   woods
     ? trees
         .map(([x, y, s], i) =>
           fir(x, y, s * 0.85, i % 2 ? "#76ab9d" : "#438475"),
         )
         .join("")
     : ""
 }`;
}
function ocean() {
  return `<rect width="256" height="256" fill="#6faec1"/>
 ${[
   [16, 52],
   [150, 26],
   [88, 164],
   [190, 216],
   [29, 231],
   [184, 119],
 ]
   .map(
     ([x, y]) =>
       `<path d="M${x} ${y}q6 6 12 0q6 6 12 0m-17 6q5 4 10 0" fill="none" stroke="#caf1e8" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>`,
   )
   .join("")}
 ${star(75, 92, 7) + star(212, 68, 4) + star(55, 188, 4) + star(137, 198, 6)}
 `;
}
export async function decorate(map, isClosed) {
  const tiles = [
    ["paper", land(false)],
    ["sea", ocean()],
    ["pines", land(true)],
  ];
  await Promise.all(
    tiles.map(async ([name, body]) => {
      const img = new Image();
      img.src =
        "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256">${body}</svg>`,
        );
      await img.decode();
      if (!isClosed()) map.addImage(name, img, { pixelRatio: 2 });
    }),
  );
  if (isClosed()) return;
  map.setPaintProperty("snow", "background-pattern", "paper");
  map.setPaintProperty("forests", "fill-pattern", "pines");
  map.setPaintProperty("parks", "fill-pattern", "pines");
  map.setPaintProperty("ocean", "fill-pattern", "sea");
}
