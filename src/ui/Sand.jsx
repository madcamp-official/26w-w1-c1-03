import React from "react";
import { NOSES, NOSE_AT, noseOf } from "../lib/noses.mjs";
import { Character } from "./Art";

const INK = "#1b1a1c";
export const FACES = [
  ["hello", "안녕"],
  ["joy", "신남"],
  ["love", "시원해"],
  ["blank", "멍"],
  ["sulk", "심통"],
  ["shock", "헉"],
];
export const WET = [
  ["젖음", "반짝이고 흠뻑", "#b98f52"],
  ["축축함", "진하고 촉촉", "#d9b878"],
  ["마름", "밝고 보송", "#fbe6b0"],
];

const crest = (x, y, widths, a) =>
  `M${x} ${y}` +
  widths
    .map(
      (w, i) =>
        `q${w / 2} ${(-2 * a * (0.8 + (0.35 * ((i * 7) % 3)) / 2)).toFixed(1)} ${w} 0`,
    )
    .join("");
// 손그림 물결 한 줄. foam이면 물마루를 따라 하얀 거품을 답니다.
export function Wave({ x = -20, y, widths, bottom, fill, a = 8, foam = true }) {
  const end = x + widths.reduce((s, w) => s + w, 0),
    top = crest(x, y, widths, a),
    w = end - x;
  return (
    <>
      <path d={`${top}V${bottom}H${x}Z`} fill={fill} />
      {foam && (
        <path
          d={`${top}v9q${-w * 0.13} 9 ${-w * 0.27} 1t${-w * 0.25} 2t${-w * 0.24} -2T${x} ${y + 10}Z`}
          fill="#fff"
        />
      )}
      <path
        d={top}
        fill="none"
        stroke={INK}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}
export const Ripple = ({ x, y, w = 28, color = "#fff" }) => (
  <path
    d={`M${x} ${y}q${w / 4} -6 ${w / 2} 0t${w / 2} 0`}
    fill="none"
    stroke={color}
    strokeWidth="3.5"
    strokeLinecap="round"
  />
);
export const Cloud = ({ x, y, s = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M8 40C-8 40-6 20 10 21 10 4 32 0 39 12 50 0 72 6 70 21 88 18 92 40 74 40Z"
    fill="#fff"
    stroke={INK}
    strokeWidth={3 / s}
    strokeLinejoin="round"
  />
);
const wide = [90, 70, 110, 84, 96, 76, 104, 88, 72, 98, 82, 108, 90, 74, 100];

// 첫 화면: 카드 전체를 가로지르는 바다와 모래밭
export function Beach() {
  return (
    <>
      <svg
        className="beach-sky"
        viewBox="0 0 1200 120"
        preserveAspectRatio="xMaxYMin slice"
        aria-hidden="true"
      >
        <Cloud x={1080} y={22} s={1.05} />
        <Cloud x={820} y={48} s={0.7} />
      </svg>
      <svg
        className="beach"
        viewBox="0 0 1200 210"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <Wave
          y={26}
          widths={wide}
          bottom={220}
          fill="#7fdbe8"
          a={5}
          foam={false}
        />
        {[70, 300, 520, 730, 960, 1130].map((x, i) => (
          <Ripple key={x} x={x} y={46 + (i % 2) * 5} />
        ))}
        <Wave x={-50} y={68} widths={wide} bottom={220} fill="#35b4d6" />
        <path
          d="M-10 124C120 100 260 112 420 106S720 92 860 104S1100 96 1212 116V220H-10Z"
          fill="#fbe6b0"
          stroke={INK}
          strokeWidth="3.5"
        />
        <g fill="#cf9f55">
          {[60, 190, 330, 470, 640, 780, 930, 1090].map((x, i) => (
            <circle key={x} cx={x} cy={132 + (i % 3) * 9} r="2.3" />
          ))}
        </g>
      </svg>
    </>
  );
}
export const Trio = () => (
  <svg className="hero-stage" viewBox="0 0 540 280" aria-hidden="true">
    <Character name="hello" x={110} y={244} size={214} />
    <Character name="love" x={430} y={244} size={218} />
    <Character className="hop" name="joy" x={270} y={256} size={262} />
  </svg>
);
export const Tideline = () => (
  <svg
    className="tideline"
    viewBox="0 0 1200 44"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <Wave x={-34} y={20} widths={wide} bottom={50} fill="#35b4d6" />
  </svg>
);

export function WetPicker({ value, change }) {
  return (
    <div className="wet-picker" role="group" aria-label="모래성 옆 모래">
      {WET.map(([name, hint, color], i) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === i}
          className={value === i ? "selected" : ""}
          onClick={() => change(i)}
        >
          <svg viewBox="0 0 44 44" aria-hidden="true">
            <circle
              cx="22"
              cy="22"
              r="19"
              fill={color}
              stroke={INK}
              strokeWidth="2.5"
            />
            {i === 0 ? (
              <path
                d="M12 18q5-5 10 0M24 28q4-4 9 0"
                fill="none"
                stroke="#fff"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ) : (
              <g fill={i === 1 ? "#a87b3d" : "#cf9f55"}>
                <circle cx="15" cy="17" r="2" />
                <circle cx="29" cy="25" r="2" />
                <circle cx="21" cy="31" r="1.6" />
              </g>
            )}
          </svg>
          <b>{name}</b>
          <small>{hint}</small>
        </button>
      ))}
    </div>
  );
}
export function FacePicker({ value, nose, change }) {
  return (
    <fieldset className="face-picker">
      <legend>모래성 캐릭터</legend>
      <div role="group" aria-label="모래성 캐릭터">
        {FACES.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-pressed={value === name}
            className={value === name ? "selected" : ""}
            onClick={() => change(name)}
          >
            <svg viewBox="0 0 100 92" aria-hidden="true">
              <Character name={name} nose={nose} x={50} y={88} size={98} />
            </svg>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
// 고른 캐릭터의 얼굴을 크게 보여 주며 코를 고릅니다.
export function NosePicker({ value, face, change }) {
  const [x, y] = NOSE_AT[face] ?? NOSE_AT.hello,
    chosen = noseOf(value);
  return (
    <fieldset className="face-picker nose-picker">
      <legend>모래성 코</legend>
      <div role="group" aria-label="모래성 코">
        {NOSES.map(([name, label]) => (
          <button
            key={name}
            type="button"
            aria-pressed={chosen === name}
            className={chosen === name ? "selected" : ""}
            onClick={() => change(name)}
          >
            {/* 그림 원래 크기(470)로 그리고 얼굴만 잘라 봅니다. */}
            <svg
              viewBox={`${x + 20 - 60} ${y + 60 - 44} 120 88`}
              aria-hidden="true"
            >
              <Character
                name={face ?? "hello"}
                nose={name}
                x={235}
                y={423}
                size={470}
              />
            </svg>
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
