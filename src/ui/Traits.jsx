import React from "react";
import { normalize } from "../lib/snowmoji.mjs";
import SnowPhoto from "./Photo";
import { emoticonUrl } from "./emoticon.mjs";

const colors = {
  black: "검정",
  gray: "회색",
  white: "하양",
  red: "빨강",
  pink: "분홍",
  orange: "주황",
  yellow: "노랑",
  green: "초록",
  blue: "파랑",
  navy: "남색",
  purple: "보라",
  brown: "갈색",
};
const none = (f, k) => f[k] === "none";
// [특징, 이름, 선택지, 숨길 조건]
const rows = [
  [
    "mood",
    "표정",
    {
      calm: "담담함",
      smile: "흐뭇함",
      smug: "으쓱함",
      laugh: "신남",
      blank: "멍함",
      sulk: "삐짐",
      shock: "놀람",
    },
  ],
  [
    "hat",
    "모자",
    {
      none: "없음 (귤)",
      top_hat: "신사 모자",
      beanie: "털모자",
      santa: "산타 모자",
      bucket: "양동이",
      straw: "밀짚모자",
      earmuffs: "귀마개",
    },
  ],
  ["hatColor", "모자 색", colors, (f) => none(f, "hat")],
  ["scarf", "목도리", { none: "없음", short: "짧게", long: "길게" }],
  ["scarfColor", "목도리 색", colors, (f) => none(f, "scarf")],
  [
    "accessory",
    "소품",
    {
      none: "없음",
      glasses: "안경",
      sunglasses: "선글라스",
      pipe: "파이프",
    },
  ],
  [
    "accessoryColor",
    "소품 색",
    colors,
    // 안경테는 늘 검은 선으로 그립니다.
    (f) => none(f, "accessory") || f.accessory === "glasses",
  ],
  ["buttons", "단추", { 0: "없음", 1: "1개", 2: "2개", 3: "3개" }],
];

// 모자를 직접 고르면 어울리는 색부터 보여 줍니다.
const hatColors = {
  top_hat: "black",
  beanie: "red",
  santa: "red",
  bucket: "blue",
  straw: "yellow",
  earmuffs: "pink",
};

// 사진의 눈사람을 캐릭터로 만드는 칸. AI가 채운 값도 여기서 고칩니다.
export default function Traits({ value, change, children }) {
  const f = normalize(value);
  return (
    <fieldset className="traits">
      <legend>눈사람 캐릭터</legend>
      <SnowPhoto src={emoticonUrl(f)} alt="캐릭터 미리보기" />
      {children}
      <div className="pair">
        {rows.map(
          ([k, title, opts, hidden]) =>
            !hidden?.(f) && (
              <label key={k}>
                {title}
                <select
                  value={f[k]}
                  onChange={(e) =>
                    change({
                      ...f,
                      [k]: k === "buttons" ? +e.target.value : e.target.value,
                      ...(k === "hat" && {
                        hatColor: hatColors[e.target.value] || f.hatColor,
                      }),
                    })
                  }
                >
                  {Object.entries(opts).map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            ),
        )}
      </div>
    </fieldset>
  );
}
