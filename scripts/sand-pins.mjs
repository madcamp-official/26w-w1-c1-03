// 모래성 지도 핀을 만듭니다. 캐릭터나 코 그림을 바꾼 뒤 `node scripts/sand-pins.mjs`로 다시 실행하세요.
import { readFileSync, readdirSync, rmSync } from "node:fs";
import sharp from "sharp";
import { NOSES, NOSE_AT, noseSvg } from "../src/lib/noses.mjs";

const out = "public/sand/pins/";
for (const old of readdirSync(out)) rmSync(out + old);
for (const face of Object.keys(NOSE_AT)) {
  const gone = face === "gone";
  const art = readFileSync(`public/sand/${face}.svg`, "utf8")
    .replace(/<metadata>.*<\/metadata>/s, "")
    .replace("<svg", `<svg x="8" y="${gone ? -2 : 8}"`)
    .replace(/width="470" height="450"/, 'width="112" height="107.2"');
  for (const [nose] of NOSES) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><clipPath id="round"><circle cx="64" cy="64" r="58"/></clipPath><circle cx="64" cy="64" r="62" fill="#fff"/><circle cx="64" cy="64" r="56" fill="${gone ? "#dbe9ee" : "#aee9f1"}"/><g clip-path="url(#round)">${art.replace("</svg>", noseSvg(face, nose) + "</svg>")}</g><circle cx="64" cy="64" r="59" fill="none" stroke="#fff" stroke-width="6"/></svg>`;
    await sharp(Buffer.from(svg), { density: 288 })
      .resize(128)
      .png({ palette: true, colours: 64 })
      .toFile(`${out}${face}-${nose}.png`);
  }
}
