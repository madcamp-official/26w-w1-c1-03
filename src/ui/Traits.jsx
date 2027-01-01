import React, { useState } from "react";
import { COLORS, OPTIONS, normalize } from "../lib/snowmoji.mjs";
import { COLOR_LABELS, FIELDS, choose } from "../lib/snowmoji-labels.mjs";
import SnowPhoto from "./Photo";
import { emoticonThumb, emoticonUrl } from "./emoticon.mjs";

const groups = [...new Set(FIELDS.map((x) => x.group))];

// 부품을 그림으로 보고 고릅니다. 묶음 → 부품 → 모양 순서로 하나씩만 펼칩니다.
function Picker({ f, change }) {
  const [key, pick] = useState("count");
  const shown = FIELDS.filter((x) => !x.show || x.show(f));
  const field = shown.find((x) => x.key === key) ?? shown[0];
  const { options } = field;
  // 부품이 잘 보이도록, 고를 때는 한 명만 똑바로 세워 보여 줍니다.
  const base = {
    ...f,
    ...(field.key !== "pose" && { pose: "stand" }),
    ...(field.key !== "count" && { count: 1 }),
  };
  return (
    <div className="picker">
      <div className="picker-groups" role="group" aria-label="부품 묶음">
        {groups.map((g) => (
          <button
            type="button"
            key={g}
            aria-pressed={g === field.group}
            onClick={() => pick(shown.find((x) => x.group === g).key)}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="picker-fields" role="group" aria-label={field.group}>
        {shown
          .filter((x) => x.group === field.group)
          .map((x) => (
            <button
              type="button"
              key={x.key}
              aria-pressed={x === field}
              onClick={() => pick(x.key)}
            >
              {x.title}
            </button>
          ))}
      </div>
      <div
        className={options ? "picker-parts" : "picker-colors"}
        role="group"
        aria-label={field.title}
      >
        {Object.entries(options ?? COLOR_LABELS).map(([name, title]) => {
          // 단추 개수와 술은 글자가 아니라 숫자와 참거짓입니다.
          const v = OPTIONS[field.key].find((x) => String(x) === name);
          return (
            <button
              type="button"
              key={name}
              aria-pressed={f[field.key] === v}
              onClick={() => change(choose(f, field.key, v))}
            >
              {options ? (
                <SnowPhoto
                  src={emoticonThumb(
                    choose(base, field.key, v),
                    field.group === "얼굴",
                  )}
                  alt=""
                />
              ) : (
                <i style={{ background: COLORS[name] }} />
              )}
              {title}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
          {(open || !!failed) && <Picker f={f} change={change} />}
        </details>
      )}
    </fieldset>
  );
}
