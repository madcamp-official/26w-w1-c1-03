import React, { useEffect, useState } from "react";
import { Snowflake, Sun, CloudRain, Clock3 } from "lucide-react";
const date = (t) =>
  new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(t);
const num = (n) => Number(n.toFixed(1));
export function summary(f) {
  if (!f) return "계산 중…";
  if (f.state === "gone") return "사라짐";
  if (f.state === "old") return "최근 상태 기록이 필요해요";
  if (f.state === "offline") return "기상 정보를 불러오지 못했어요";
  if (f.state === "beyond") return date(f.until) + " 이후";
  return date(f.gone) + (f.state === "past" ? "경 소멸 추정" : "경");
}
function timeLeft(ms) {
  if (ms <= 0) return "예상 시각이 지났어요. 실제 상태를 확인해 주세요.";
  const m = Math.ceil(ms / 60000);
  return [
    m >= 1440 ? Math.floor(m / 1440) + "일" : "",
    m >= 60 ? Math.floor((m % 1440) / 60) + "시간" : "",
    m % 60 ? (m % 60) + "분" : "",
    "남음",
  ]
    .filter(Boolean)
    .join(" ");
}
export function useForecast(id, rev) {
  const [f, update] = useState();
  useEffect(() => {
    let live = true,
      busy = false;
    async function tick() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const r = await fetch("/api/forecast/" + id, { cache: "no-store" });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (live) update(data);
      } catch {
        if (live)
          update((old) =>
            old?.stamp ? { ...old, stale: true } : { state: "offline" },
          );
      } finally {
        busy = false;
      }
    }
    tick();
    const loop = setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      live = false;
      clearInterval(loop);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [id, rev]);
  return f;
}
function Light({ title, w }) {
  if (!w) return <div>{title} · 기상 자료 없음</div>;
  return (
    <div>
      {title} · {Math.round(w.direct + w.diffuse)} W/m² · 일조{" "}
      {Math.round(w.sunny / 60)}분
    </div>
  );
}
export function Melt({ f, preview = false }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(tick);
  }, []);
  const w = f?.current,
    day = f?.next;
  return (
    <section className="forecast melt" aria-live="polite">
      <div className="melt-head">
        <Clock3 /> {preview ? "등록 전 예상" : "녹을 것으로 예상되는 시각"} ·
        한국 시간
      </div>
      <h3>{summary(f)}</h3>
      {f?.gone != null && <div>{timeLeft(f.gone - now)}</div>}
      {f?.state === "beyond" && (
        <div>현재 예보 기간에는 완전히 녹지 않을 것으로 보여요.</div>
      )}
      {f?.state === "old" && (
        <div>과거 날씨 자료가 부족해요. 다시 방문해 상태를 기록해 주세요.</div>
      )}
      {w && day && (
        <>
          <div className="melt-now">
            현재 예보 &nbsp; {num(w.temp)}°C · 습도 {Math.round(w.humidity)}% ·
            바람 {num(w.wind)}m/s
          </div>
          <div className="melt-next">
            <span>
              <Sun />
              {num(day.sunny)}시간<small>일조</small>
            </span>
            <span>
              <CloudRain />
              {num(day.rain)}mm<small>비</small>
            </span>
            <span>
              <Snowflake />
              {num(day.snow)}cm<small>새 눈</small>
            </span>
          </div>
          <small>
            앞으로 24시간 · {num(day.low)} ~ {num(day.high)}°C
          </small>
          <details open={preview}>
            <summary>일사량과 계산 조건</summary>
            <Light title="촬영·제작 시각" w={f.capture} />
            <Light
              title={preview ? "지금 등록하면" : "등록 시각"}
              w={f.uploaded}
            />
            <Light title="현재" w={w} />
            <div>
              직사 {Math.round(w.direct)} · 산란 {Math.round(w.diffuse)} W/m² ·
              구름 {Math.round(w.cloud)}%
            </div>
            <div>
              이슬점 {num(w.dew)}°C · 돌풍 {num(w.gust)}m/s · 지면{" "}
              {w.soil == null ? "기온으로 대체" : num(w.soil) + "°C"} · 적설{" "}
              {num(w.cover * 100)}cm
            </div>
            <div>
              높이 {f.size}cm · 몸통 지름 약 {Math.round(f.diameter)}cm ·{" "}
              {f.shade}
            </div>
            <small>
              해당 시간대의 지역 기상 모델 값입니다. 그림자, 지면과 눈 상태는
              입력값을 반영합니다.
            </small>
          </details>
        </>
      )}
      {f?.stamp && (
        <small>
          {f.stale ? "갱신 실패 · 이전 자료 사용 중" : "예보 조회"}{" "}
          {date(f.stamp)} · Open-Meteo
        </small>
      )}
      <small>
        재미로 보는 추정치예요. 실제 상태는 방문 기록으로 확인하세요.
      </small>
    </section>
  );
}
export function Preview({ b }) {
  const [f, set] = useState();
  const body = JSON.stringify({
    lat: +b.lat.toFixed(2),
    lng: +b.lng.toFixed(2),
    size: +b.size,
    diameter: +b.diameter,
    taken: +b.taken,
    site: b.site,
    sun: +b.sun,
    status: b.status,
    shape: b.shape,
    density: +b.density,
  });
  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!controller.signal.aborted) set({ body, data });
      } catch {
        if (!controller.signal.aborted)
          set({ body, data: { state: "offline" } });
      }
    }, 550);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [body]);
  return <Melt preview f={f?.body === body ? f.data : null} />;
}
