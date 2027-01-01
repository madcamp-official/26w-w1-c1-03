import { summer } from "./season";

const korea = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export default function MeltTime({ p, now }) {
  if (p.status !== "사라짐") return null;
  const confirmed = Number(p.gone_at),
    predicted = Number(p.predicted_gone);
  const estimate =
    predicted > 0 &&
    predicted >= Number(p.taken || 0) &&
    predicted <= (confirmed || now);
  const at = estimate ? predicted : confirmed;
  const what = summer() ? "무너진" : "녹은";
  if (!at) return <div className="melt-time">{what} 시각 미상</div>;
  const date = new Date(at);
  return (
    <div className="melt-time">
      <span>{what + (estimate ? " 시각 추정" : " 걸 확인한 시각")}</span>
      <time dateTime={date.toISOString()}>{korea.format(date)}</time>
    </div>
  );
}
