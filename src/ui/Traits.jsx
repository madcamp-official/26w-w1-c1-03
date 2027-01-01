import React, { useState } from "react";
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

// 사진의 눈사람을 캐릭터로 보여 줍니다. AI가 만들고, 고치고 싶거나 AI를 쓸 수 없을 때만 직접 고릅니다.
export default function Traits({ value, change, ai, state, make }) {
  const f = normalize(value);
  const reading = state === "reading",
    done = state === "done";
  // 저장해 둔 캐릭터나 AI가 만든 결과가 있으면 접어 둡니다.
  const [open, toggle] = useState(!ai);
  const failed = ai && state && !reading && !done;
  return (
    <fieldset className="traits">
      <legend>눈사람 캐릭터</legend>
      <div className={reading ? "reading" : ""}>
        <SnowPhoto src={emoticonUrl(f)} alt="캐릭터 미리보기" />
      </div>
      <p role="status">
        {reading
          ? "AI가 사진과 닮게 그리고 있어요…"
          : done
            ? "사진을 보고 만들었어요."
            : failed
              ? state
              : ai
                ? ""
                : "사진 속 눈사람과 닮게 골라 주세요."}
      </p>
      {ai && !reading && (
        <button type="button" onClick={make}>
          {done ? "AI로 다시 만들기" : "AI로 사진과 닮게 만들기"}
        </button>
      )}
      {!reading && (
        <details
          open={open || !!failed}
          onToggle={(e) => toggle(e.currentTarget.open)}
        >
          <summary>직접 고치기</summary>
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
                          [k]:
                            k === "buttons" ? +e.target.value : e.target.value,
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
        </details>
      )}
    </fieldset>
  );
}
