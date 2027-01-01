export const palettes = [
  ["#8cc8ee", "#417fa0", "#f66e4b"],
  ["#c7b9ef", "#675993", "#8060d9"],
  ["#8fcfc8", "#247673", "#ee546a"],
  ["#ffb7a7", "#b55f7d", "#39487b"],
  ["#8ca7e8", "#3c5c9f", "#ffb933"],
  ["#abcaeb", "#4e87ad", "#0bb7be"],
];
export const names = ["귤", "라벤더", "민트", "노을", "별밤", "하늘"];
export function validReference(i) {
  return Number.isInteger(i) && i >= 0 && i < palettes.length;
}
// Only the fixed preset index is accepted from the client. Photo-derived
// dimensions and colors come from the server's silhouette and pigment tables.
export function referenceFigure(i) {
  if (!validReference(i)) throw new RangeError("Unknown illustration");
  return figure(i, { offset: i % 2 ? 26 : -12, lean: 0, radius: 61, wide: 83 });
}
export function figure(i, { offset = 0, lean, radius, wide, hat, accent }) {
  const [, tree, red] = palettes[i],
    snow = "url(#b" + i + ")";
  const cap = hat || red;
  const ornament =
    i === 0
      ? '<ellipse cx="240" cy="47" rx="26" ry="20" fill="#ff9823"/><path d="M240 29Q246 8 268 18Q262 33 240 29" fill="#318854"/>'
      : `<path d="M181 93Q185 32 240 30T300 93Z" fill="${cap}"/><circle cx="240" cy="29" r="17" fill="white"/><rect x="175" y="73" width="130" height="23" rx="11" fill="${cap}"/>`;
  return `<g transform="translate(${offset} 0)">
 <path d="M183 214L118 159M128 169V143M300 211L362 149M345 166L374 165" stroke="#65443f" stroke-width="8" stroke-linecap="round"/>
 <ellipse cx="240" cy="223" rx="${wide}" ry="71" fill="${snow}"/>
 <g transform="translate(${240 + lean} 0) scale(${radius / 61} 1) translate(-240 0) rotate(${i % 2 ? 9 : -7} 240 140)">
 <circle cx="240" cy="119" r="61" fill="${snow}"/>
 <g fill="#213049"><circle cx="213" cy="117" r="6"/><circle cx="267" cy="117" r="6"/></g>
 <g fill="#ffadab"><ellipse cx="213" cy="133" rx="11" ry="6"/><ellipse cx="267" cy="133" rx="11" ry="6"/></g>
 <path d="M230 143Q240 152 250 143" fill="none" stroke="#23344a" stroke-width="4" stroke-linecap="round"/>
 <path d="M238 119L260 129L236 131Q229 125 238 119" fill="#ff922d"/>${ornament}
 </g>
 <path d="M191 166Q240 188 289 166M276 175L293 229" stroke="${accent || red}" stroke-width="23" stroke-linecap="round" fill="none"/>
 <circle cx="236" cy="211" r="7" fill="${tree}"/><circle cx="236" cy="242" r="7" fill="${tree}"/></g>`;
}
