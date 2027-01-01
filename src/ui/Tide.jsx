import React, { useEffect, useState } from "react";
import { CloudRain, Waves, Droplets } from "lucide-react";
import { Character } from "./Art";
import { Cloud, Ripple, Wave, WET } from "./Sand";

const min = 60000,
  hour = 60 * min;
const parts = (t) => {
  const d = new Date(t + 9 * hour);
  return {
    day: Math.floor(d / (24 * hour)),
    h: d.getUTCHours(),
    m: d.getUTCMinutes(),
    d,
  };
};
const clock = ({ h, m }, half = true) =>
  (half ? (h < 12 ? "오전 " : "오후 ") : "") +
  (((h + 11) % 12) + 1) +
  ":" +
  String(m).padStart(2, "0");
const ten = (t) => Math.round(t / (10 * min)) * 10 * min;
function dayName(t, now = Date.now()) {
  const a = parts(t),
    n = a.day - parts(now).day;
  return (
    { "-1": "어제", 0: "오늘", 1: "내일", 2: "모레" }[n] ??
    `${a.d.getUTCMonth() + 1}월 ${a.d.getUTCDate()}일`
  );
}
const when = (t) => dayName(t) + " " + clock(parts(ten(t)));
// 어림한 값이라 10분 단위의 범위로만 보여 줍니다.
function span(a, b) {
  const x = parts(ten(a)),
    y = parts(ten(b));
  return (
    dayName(a) +
    " " +
    clock(x) +
    "~" +
    (x.day !== y.day ? dayName(b) + " " : "") +
    clock(y, x.day !== y.day || x.h < 12 !== y.h < 12)
  );
}
export function tideSummary(f) {
  if (!f) return "계산 중…";
  if (f.state === "gone") return "파도가 데려감";
  if (f.state === "old") return "찍은 지 오래돼서 계산할 수 없어요";
  if (f.state === "offline") return "바다 자료를 불러오지 못했어요";
  if (f.state === "nosea") return "파도가 닿지 않는 곳이에요";
  if (f.state === "beyond") return "며칠 동안은 물이 닿지 않아요";
  return span(f.a, f.b) + (f.kind === "hit" ? "쯤" : "");
}
// 카드의 작은 표시. 남은 시간도 어림으로만 말합니다.
export function tideBadge(f, now) {
  if (!f) return null;
  if (f.state === "nosea") return ["파도 걱정 없음", false];
  if (f.state === "beyond") return ["며칠은 안전", false];
  if (f.a == null) return null;
  if (now > f.b)
    return f.kind === "hit" ? ["파도 다녀감?", true] : ["고비 지남", false];
  if (now >= f.a)
    return [f.kind === "hit" ? "파도 닿는 중" : "지금 고비", true];
  const m = (f.a - now) / min,
    soon = m < 3 * 60,
    left =
      m < 60
        ? Math.max(10, Math.round(m / 10) * 10) + "분"
        : m < 24 * 60
          ? Math.round(m / 60) + "시간"
          : Math.round(m / 1440) + "일";
  return [(f.kind === "hit" ? "파도까지 약 " : "고비까지 약 ") + left, soon];
}
function why(f) {
  if (f.state === "nosea")
    return "가까운 바다의 물높이 자료가 없는 곳이에요. 비와 바람, 마른 모래가 더 걱정이에요.";
  if (f.state === "offline") return "잠시 뒤에 다시 계산해 볼게요.";
  if (f.state === "old")
    return "지금 모습을 다시 찍어 새로 등록하면 계산할 수 있어요.";
  if (f.state === "beyond")
    return "앞으로 올 밀물이 모래성 자리보다 낮을 것 같아요.";
  if (f.state === "past")
    return f.kind === "hit"
      ? "물이 닿았을 시간이 지났어요. 아직 버티고 있는지 알려 주세요!"
      : "고비가 지났어요. 아직 버티고 있는지 알려 주세요!";
  if (f.missed)
    return `${when(f.missed)} 밀물은 무사할 것 같아요. 그다음 더 큰 물이 고비예요.`;
  if (f.kind === "maybe")
    return f.wet === 2
      ? "모래가 말라 있어서 물이 오는 자리인지 확실하지 않아요. 이때만 넘기면 한숨 돌려요."
      : "물이 아슬아슬하게 닿을 수 있는 자리예요. 이때만 넘기면 한숨 돌려요.";
  if (f.falling)
    return `${f.wet ? "30분~1시간 반 전에" : "조금 전에"} 물이 빠진 자리예요. 물은 같은 높이로 다시 돌아와요.`;
  return f.wet
    ? "물이 차오르는 중이고 모래가 축축해요. 파도가 가까워지고 있어요."
    : "물이 차오르는 중이고 모래가 젖어 있어요. 파도가 바로 앞이에요.";
}
const heightAt = (curve, t) => {
  const i = curve.findIndex(([x]) => x >= t);
  if (i < 0) return curve.at(-1)[1];
  if (!i) return curve[0][1];
  const [a, b] = [curve[i - 1], curve[i]];
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
};
function Chart({ f, t }) {
  const { curve } = f,
    from = curve[0][0],
    to = curve.at(-1)[0],
    hs = curve.map(([, h]) => h),
    low = Math.min(...hs),
    size = Math.max(...hs) - low || 1;
  const X = (v) => 14 + ((v - from) / (to - from)) * 332,
    Y = (h) => 92 - ((h - low) / size) * 68;
  const line =
    "M" +
    curve.map(([x, h]) => X(x).toFixed(1) + " " + Y(h).toFixed(1)).join("L");
  // 글자가 겹치지 않게 간격이 좁은 물때는 건너뜁니다.
  const labels = [];
  for (const [x, high] of f.turns)
    if (!labels.length || X(x) - X(labels.at(-1)[0]) > 78)
      labels.push([x, high]);
  return (
    <>
      <svg
        className="tide-chart"
        viewBox="0 0 360 126"
        role="img"
        aria-label={"물 높이 곡선. " + tideSummary(f)}
      >
        {f.a != null && (
          <rect
            x={X(f.a)}
            y="8"
            width={Math.max(8, X(f.b) - X(f.a))}
            height="90"
            rx="5"
            fill={f.kind === "hit" ? "#ffb9ad" : "#ffe6a3"}
          />
        )}
        <path d={line + `V98H${X(from)}Z`} fill="#b9eef4" opacity=".55" />
        <path
          d={line}
          fill="none"
          stroke="#0c6d92"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 98H350"
          stroke="#1b1a1c"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle
          cx={X(f.taken)}
          cy={Y(heightAt(curve, f.taken))}
          r="8"
          fill="#fff"
          stroke="#1b1a1c"
          strokeWidth="3"
        />
        {t != null && t >= from && t <= to && (
          <circle
            cx={X(t)}
            cy={Y(heightAt(curve, t))}
            r="8"
            fill="#ff7f6e"
            stroke="#1b1a1c"
            strokeWidth="3"
          />
        )}
        {labels.map(([x, high]) => (
          <text
            key={x}
            x={Math.min(322, Math.max(36, X(x)))}
            y="117"
            textAnchor="middle"
            fontSize="12.5"
            fill="#3f5259"
          >
            {high ? "밀물" : "썰물"} {parts(x).h}:
            {String(parts(x).m).padStart(2, "0")}
          </text>
        ))}
      </svg>
      <div className="tide-legend">
        <span>
          <i className="shot" />
          찍은 때
        </span>
        {f.a != null && (
          <span>
            <i className={f.kind} />
            {f.kind === "hit" ? "파도가 닿는 때" : "고비"}
          </span>
        )}
        {t != null && (
          <span>
            <i className="here" />
            미리 보는 때
          </span>
        )}
      </div>
    </>
  );
}
// 시간을 밀면 물이 차오르고 모래성 표정이 바뀝니다.
function Later({ f, face, nose, t, set }) {
  const { curve, a, b } = f;
  const first = Math.max(f.taken, Math.min(f.now, a - 20 * min)),
    last = Math.min(b + 40 * min, curve.at(-1)[0]);
  const hs = curve.map(([, h]) => h),
    low = Math.min(...hs),
    full = heightAt(curve, b) - low || 1,
    water = 226 - Math.max(0, (heightAt(curve, t) - low) / full) * 62;
  const name =
    t < a
      ? face
      : f.kind === "maybe"
        ? "shock"
        : t < a + (b - a) / 3
          ? "shock"
          : t < b
            ? "melting"
            : "gone";
  return (
    <div className="tide-later">
      <svg viewBox="0 0 390 240" aria-hidden="true">
        <rect width="390" height="240" fill="#9fe4ee" />
        <Cloud x={22} y={20} s={0.85} />
        <Cloud x={318} y={46} s={0.55} />
        <Wave
          y={104}
          widths={[84, 66, 98, 72, 90]}
          bottom={250}
          fill="#7fdbe8"
          a={5}
          foam={false}
        />
        <Wave
          x={-30}
          y={132}
          widths={[92, 70, 86, 64, 110]}
          bottom={250}
          fill="#35b4d6"
          a={6}
        />
        <path
          d="M-10 172C70 148 150 158 210 153S330 146 402 164V250H-10Z"
          fill="#fbe6b0"
          stroke="#1b1a1c"
          strokeWidth="3.5"
        />
        <Character name={name} nose={nose} x={195} y={210} size={206} />
        <g transform={`translate(0 ${water})`}>
          <Wave
            x={-26}
            y={0}
            widths={[72, 96, 60, 88, 66, 78]}
            bottom={160}
            fill="#35b4d6"
          />
          <Ripple x={44} y={28} color="#a9e9ef" />
          <Ripple x={222} y={24} color="#a9e9ef" />
          <Ripple x={318} y={38} color="#a9e9ef" />
        </g>
      </svg>
      <label>
        <span>시간을 밀어서 미리 보기</span>
        <b>{when(t)}</b>
        <input
          type="range"
          min={first}
          max={last}
          step={5 * min}
          value={t}
          aria-valuetext={when(t)}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    </div>
  );
}
export function Tide({ f, preview = false, face = "hello", nose }) {
  const [moved, move] = useState(null);
  const ready = f?.curve?.length > 1,
    playable = ready && !preview && f.a != null && f.state !== "past";
  const t = playable
    ? (moved ?? Math.max(f.taken, Math.min(f.now, f.b)))
    : null;
  const title =
    f?.state === "past"
      ? f.kind === "hit"
        ? "파도가 닿았을 시간"
        : "지나간 고비"
      : f?.kind === "maybe"
        ? "이때가 고비예요"
        : "파도가 닿을 것 같은 시간";
  return (
    <section
      className="forecast melt tide"
      aria-live={preview ? "polite" : undefined}
    >
      <div className="melt-head">
        <Waves /> {preview ? "등록 전 예상 · " : ""}
        {title} · 한국 시간
      </div>
      <h3>{tideSummary(f)}</h3>
      {f && f.state !== "gone" && <p className="tide-why">{why(f)}</p>}
      {playable && <Later f={f} face={face} nose={nose} t={t} set={move} />}
      {ready && <Chart f={f} t={t} />}
      {f?.stamp && f.state !== "old" && (
        <div className="tide-facts">
          <span>
            <Droplets />
            찍을 때 모래 <b>{WET[f.wet][0]}</b>
          </span>
          {f.wave != null && (
            <span>
              <Waves />
              파도 높이 <b>{f.wave.toFixed(1)}m</b>
            </span>
          )}
          {f.weather && (
            <span>
              <CloudRain />비 <b>{f.rain ? when(f.rain.t) : "예보 없음"}</b>
            </span>
          )}
        </div>
      )}
      {f?.state === "nosea" && f.rain && (
        <p className="tide-why">비 예보는 {when(f.rain.t)}부터예요.</p>
      )}
      {f?.range < 0.5 && (
        <p className="tide-why">
          밀물과 썰물 차이가 {Math.max(1, Math.round(f.range * 100))}cm뿐인
          바다예요. 여기서는 물때보다 파도와 비가 더 중요해요.
        </p>
      )}
      {f?.source === "khoa" && (
        <small>
          물때: 국립해양조사원 {f.place} 예보 (약 {f.km}km 거리)
        </small>
      )}
      {f?.source === "open-meteo" && (
        <small>
          물높이: Open-Meteo 바다 모델. 해안에서는 실제 물때와 다를 수 있어요.
        </small>
      )}
      <small>
        재미로 보는 추정치예요. 파도가 높으면 더 일찍 닿아요. 바닷가 안전은 공식
        물때와 현장 안내를 확인하세요.
      </small>
    </section>
  );
}
export function TidePreview({ b }) {
  const [f, set] = useState();
  const body = JSON.stringify({
    season: "summer",
    lat: +(+b.lat).toFixed(2),
    lng: +(+b.lng).toFixed(2),
    taken: +b.taken,
    status: b.status,
    shore: b.shore,
  });
  useEffect(() => {
    const controller = new AbortController();
    const wait = setTimeout(async () => {
      let data = { state: "offline" };
      try {
        const r = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        });
        if (r.ok) data = await r.json();
      } catch {
        // 아래에서 불러오지 못했다고 알립니다.
      }
      if (!controller.signal.aborted) set({ body, data });
    }, 300);
    return () => {
      clearTimeout(wait);
      controller.abort();
    };
  }, [body]);
  return <Tide preview f={f?.body === body ? f.data : null} />;
}
