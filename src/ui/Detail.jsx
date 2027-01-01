import MeltTime from "./MeltTime";
import { Melt, useForecast, summary } from "./Melt";
import SnowPhoto from "./Photo";
import React, { useEffect, useState, useEffectEvent } from "react";
import {
  Heart,
  Share2,
  Link2,
  Camera,
  Footprints,
  LocateFixed,
} from "lucide-react";
import { api, Picture, Badge, read, date, notify } from "./main";
import { locate } from "./locate";
import { toast } from "./toast";
import { Tide, tideSummary } from "./Tide";
import { brand, say, season, summer } from "./season";
import SnowMap from "./Map";

function postUrl(id) {
  return location.origin + "/post/" + id;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

async function share(p, estimate) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1600;
  const ctx = canvas.getContext("2d");

  // 따뜻한 크림 도트 페이퍼 배경
  ctx.fillStyle = summer() ? "#d9f6f8" : "#fffbf2";
  ctx.fillRect(0, 0, 900, 1600);
  ctx.fillStyle = summer() ? "#a9dfe8" : "#e6dfd0";
  for (let y = 32; y < 1600; y += 36) {
    for (let x = 32; x < 900; x += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 외곽 카드 프레임
  ctx.fillStyle = "#1b1a1c";
  roundRect(ctx, 48, 52, 816, 1508, 36);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 38, 42, 816, 1508, 36);
  ctx.fill();
  ctx.strokeStyle = "#1b1a1c";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Snowlog 로고 헤더
  try {
    const logo = new Image();
    logo.src = summer() ? "/sand/logo.svg" : "/logo.svg";
    await logo.decode();
    ctx.drawImage(logo, 74, 82, summer() ? 232 : 276, 80);
  } catch {
    ctx.fillStyle = "#1b1a1c";
    ctx.font = "800 48px sans-serif";
    ctx.fillText(brand(), 78, 138);
  }

  // 상태·시계 배지
  const badgeText = "⏱ " + say(p.status) + " · " + estimate;
  ctx.font = "700 28px sans-serif";
  const bw = Math.min(720, ctx.measureText(badgeText).width + 48);
  ctx.fillStyle =
    p.status === "사라짐"
      ? "#eceef2"
      : p.status === "녹는 중"
        ? "#ffebd1"
        : "#d9f0df";
  roundRect(ctx, 78, 192, bw, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "#1b1a1c";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#1b1a1c";
  ctx.fillText(badgeText, 102, 230, bw - 48);

  // 사진/일러스트 포토 프레임
  ctx.fillStyle = "#eef8fa";
  roundRect(ctx, 78, 282, 736, 760, 24);
  ctx.fill();
  ctx.save();
  roundRect(ctx, 78, 282, 736, 760, 24);
  ctx.clip();
  if (p.image || p.sample != null) {
    const img = new Image();
    const svg = p.image
      ? null
      : document.querySelector("article .cover svg")?.cloneNode(true);
    const figure = svg?.querySelector("image");
    if (figure) {
      figure.setAttribute(
        "href",
        "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(
            await (await fetch(figure.getAttribute("href"))).text(),
          ),
      );
    }
    img.src = p.image
      ? "/api/photo/posts/" + p.id
      : "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(
          svg.outerHTML
            .replace(
              "<svg",
              '<svg xmlns="http://www.w3.org/2000/svg" height="320"',
            )
            .replace('width="100%"', 'width="480"'),
        );
    await img.decode();
    const scale = Math.max(736 / img.width, 760 / img.height);
    ctx.drawImage(
      img,
      78 + (736 - img.width * scale) / 2,
      282 + (760 - img.height * scale) / 2,
      img.width * scale,
      img.height * scale,
    );
  } else {
    ctx.fillStyle = "#1b1a1c";
    ctx.font = "700 44px sans-serif";
    ctx.fillText("Instagram · " + p.name, 120, 660, 660);
  }
  ctx.restore();
  ctx.strokeStyle = "#1b1a1c";
  ctx.lineWidth = 5;
  roundRect(ctx, 78, 282, 736, 760, 24);
  ctx.stroke();

  // 하단 캡션
  ctx.fillStyle = "#1b1a1c";
  ctx.font = "800 64px sans-serif";
  ctx.fillText(p.name, 80, 1140, 732);
  ctx.fillStyle = "#5d5c62";
  ctx.font = "700 36px sans-serif";
  ctx.fillText(p.area, 80, 1212, 732);
  if (p.intro) {
    ctx.fillStyle = "#2f2e33";
    ctx.font = "500 30px sans-serif";
    ctx.fillText(p.intro.slice(0, 42), 80, 1286, 732);
  }
  ctx.fillStyle = "#8a8680";
  ctx.font = "600 26px sans-serif";
  ctx.fillText(postUrl(p.id), 80, 1482, 732);

  const file = new File(
    [await new Promise((r) => canvas.toBlob(r))],
    `${brand().toLowerCase()}-${p.id}.png`,
    { type: "image/png" },
  );
  if (navigator.canShare?.({ files: [file] }))
    return navigator.share({
      files: [file],
      url: postUrl(p.id),
      title: p.name + " · " + brand(),
    });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast("공유 카드를 저장했어요!", "ok");
}

export default function Detail({ id, me, close, login, edit, change }) {
  const [p, set] = useState(),
    [body, type] = useState(""),
    [rev, reload] = useState(0),
    [reporting, setReporting] = useState(false),
    [deleting, setDeleting] = useState(false),
    [visitOpen, setVisitOpen] = useState(false),
    [verifying, setVerifying] = useState(""),
    [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const path = "/posts/" + id;
  const dismiss = useEffectEvent(close),
    follow = useEffectEvent(change);
  useEffect(() => {
    let live = true;
    api(path)
      .then((p) => {
        if (!live) return;
        // 다른 계절의 글이면 화면도 그 계절로 바꿉니다.
        if (p.season !== season()) follow(p.season);
        else set(p);
      })
      .catch((e) => {
        if (!live) return;
        notify(e);
        dismiss();
      });
    return () => {
      live = false;
    };
  }, [rev, path, id]);
  const forecast = useForecast(id, rev),
    estimate = summer() ? tideSummary(forecast) : summary(forecast);
  if (!p) return <p>불러오는 중…</p>;
  async function act(action, data) {
    if (!me.name) return login();
    try {
      await api(path + "/" + action, data);
      if (action === "comment") {
        type("");
        toast("댓글을 남겼어요!", "ok");
      }
      if (action === "visit") {
        setVisitOpen(false);
        toast(
          data.visited === false
            ? "방문 표시를 취소했어요."
            : data.method === "gps"
              ? "GPS 위치 인증으로 방문 도장을 찍었어요!"
              : "사진 인증으로 방문 도장을 찍었어요!",
          data.visited === false ? "info" : "ok",
        );
      }
      reload((x) => x + 1);
      return true;
    } catch (e) {
      notify(e);
      return false;
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(postUrl(p.id));
      toast("공유 링크를 복사했어요!", "ok");
    } catch {
      toast(postUrl(p.id));
    }
  }
  const visitClosed = p.status === "사라짐" && !p.visited;
  async function verifyGps() {
    if (!me.name) return login();
    setVerifying("gps");
    try {
      const [lat, lng] = await locate({ visit: true, timeout: 12000 });
      await act("visit", { method: "gps", lat, lng });
    } catch (e) {
      notify(e);
    } finally {
      setVerifying("");
    }
  }
  async function verifyPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!me.name) return login();
    if (
      !confirm(
        say(
          "등록 사진과 인증 사진을 Google Gemini에 전송해 같은 눈사람인지 비교할까요? Snowlog는 인증 사진을 저장하지 않아요.",
        ),
      )
    )
      return;
    setVerifying("photo");
    try {
      const photo = await read(file);
      await act("visit", { method: "photo", photo, consent: true });
    } catch (err) {
      notify(err);
    } finally {
      setVerifying("");
    }
  }
  return (
    <div className="detail-note">
      <div className="note-header">
        <div className="note-date-line">
          <span>{p.area}</span>
          <span>·</span>
          <span>{date(p.taken)}</span>
        </div>
        <div className="note-title-row">
          <h2>{p.name}</h2>
          <span className="note-maker">
            {p.maker === "made" ? "직접 만듦" : "발견함"}
          </span>
        </div>
      </div>
      <div className="note-photo">
        <div className="cover">
          <Picture p={p} detail />
          <Badge p={p} countdown={forecast} now={now} />
        </div>
        <div className="note-intro-wrap">
          <p className={"note-intro" + (p.intro ? "" : " placeholder")}>
            {p.intro || `${p.area}에서 만난 ${say("소중한 겨울 눈사람")}`}
          </p>
          <span className="note-sign">— {p.nickname}</span>
        </div>
      </div>
      <div className="note-meta-tags">
        <span>{p.visibility === "exact" ? "정확한 위치" : "대략적 위치"}</span>
        <span>{p.gps ? "GPS 기록" : "지도 지정"}</span>
        <span>등록 {date(p.created)}</span>
      </div>
      {p.status === "사라짐" ? (
        <MeltTime p={p} now={now} />
      ) : summer() ? (
        <Tide
          key={p.id}
          f={forecast}
          face={p.shore?.face}
          nose={p.shore?.nose}
        />
      ) : (
        <Melt f={forecast} />
      )}
      <div className="line actions">
        <button
          aria-label={"좋아요 " + p.hearts + "개"}
          aria-pressed={!!p.liked}
          onClick={() => act("like", { liked: !p.liked })}
        >
          <Heart className={p.liked ? "liked" : ""} />
          {p.hearts}
        </button>
        <button
          className={p.visited ? "visit-btn active" : "visit-btn"}
          disabled={visitClosed || !!verifying}
          title={
            visitClosed
              ? summer()
                ? "파도가 데려간 모래성은 방문 인증이 끝났어요."
                : "녹은 눈사람은 방문 인증이 끝났어요."
              : undefined
          }
          aria-expanded={p.visited || visitClosed ? undefined : visitOpen}
          aria-label={
            (visitClosed
              ? "방문 종료 "
              : p.visited
                ? "방문 취소 "
                : "방문 인증 ") +
            (p.visits ?? 0) +
            "명"
          }
          aria-pressed={!!p.visited}
          onClick={() => {
            if (!me.name) return login();
            if (p.visited) {
              setVerifying("cancel");
              act("visit", { visited: false }).finally(() => setVerifying(""));
            } else setVisitOpen((v) => !v);
          }}
        >
          <Footprints className={p.visited ? "visited" : ""} />
          방문 {p.visits ?? 0}
        </button>
        <button
          onClick={() =>
            share(p, estimate).catch(
              (e) => e.name !== "AbortError" && notify(e),
            )
          }
        >
          <Share2 />
          공유 카드
        </button>
        <button type="button" onClick={copyLink}>
          <Link2 />
          링크 복사
        </button>
        {p.mine && !deleting && (
          <>
            <button onClick={() => edit(p)}>수정</button>
            <button onClick={() => setDeleting(true)}>삭제</button>
          </>
        )}
      </div>
      {visitOpen && !p.visited && !visitClosed && (
        <section className="visit-verify" aria-label="방문 인증 방법 선택">
          <div className="visit-verify-head">
            <span>방문 도장 받기</span>
            <button
              type="button"
              disabled={!!verifying}
              className="visit-close"
              aria-label="닫기"
              onClick={() => setVisitOpen(false)}
            >
              ×
            </button>
          </div>
          <small>
            {say(
              p.visibility === "exact"
                ? "눈사람 반경 300m 이내 GPS 인증"
                : "눈사람 주변(약 1.5km 이내) GPS 인증",
            )}
            . 인증 위치는 저장하지 않아요.
          </small>
          <div className="visit-methods">
            <button type="button" disabled={!!verifying} onClick={verifyGps}>
              <LocateFixed />
              {verifying === "gps" ? "위치 확인 중…" : "GPS 위치 인증"}
            </button>
            {me.ai && p.image && (
              <label className={"visit-photo-btn" + (verifying ? " busy" : "")}>
                <Camera />
                {verifying === "photo" ? "사진 확인 중…" : "현장 사진 인증"}
                <input
                  capture="environment"
                  aria-label="현장 사진 인증"
                  type="file"
                  accept="image/*"
                  disabled={!!verifying}
                  onChange={verifyPhoto}
                />
              </label>
            )}
          </div>
          {(!me.ai || !p.image) && (
            <small>
              {!p.image
                ? "비교할 원본 사진이 없어 GPS로만 인증할 수 있어요."
                : "현재 사진 인증을 사용할 수 없어요."}
            </small>
          )}
        </section>
      )}
      {p.mine && deleting && (
        <div className="confirm-bar">
          <span>게시물과 변화 기록을 모두 삭제할까요?</span>
          <div className="confirm-btns">
            <button
              type="button"
              className="danger"
              onClick={async () => {
                try {
                  await api(path, {}, "DELETE");
                  toast("게시물을 삭제했어요.", "ok");
                  close();
                } catch (e) {
                  notify(e);
                }
              }}
            >
              삭제
            </button>
            <button type="button" onClick={() => setDeleting(false)}>
              취소
            </button>
          </div>
        </div>
      )}
      <SnowMap pos={[p.lat, p.lng]} mark={p} />
      {p.visitors?.length > 0 && (
        <section className="visitors">
          <h4>
            <Footprints />
            다녀간 사람들 ({p.visits ?? p.visitors.length}명)
          </h4>
          <div className="visitor-chips">
            {p.visitors.map((v, idx) => (
              <span key={idx}>{v.nickname}</span>
            ))}
          </div>
        </section>
      )}
      <h3>생존 · 변화 기록</h3>
      <p>
        {date(p.taken)} · {p.nickname} · {p.size}cm
        {!summer() && " · " + p.shape}
      </p>
      {p.history.map((h) => (
        <div className="history-item" key={h.id}>
          <p>
            <b>{h.nickname}</b> · {date(h.created)} · {say(h.status)}
            {h.estimate ? ` · 직전 예상 ${h.estimate}` : ""}
          </p>
          {h.image && (
            <SnowPhoto alt="상태 기록" src={"/api/photo/history/" + h.id} />
          )}
        </div>
      ))}
      <form
        className="report-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!me.name) return login();
          const form = e.currentTarget;
          const f = new FormData(form),
            photo = f.get("photo");
          if (!p.mine && (!photo || !photo.size)) {
            return toast("현장 사진을 함께 올려 주세요.", "error");
          }
          setReporting(true);
          try {
            const ok = await act("history", {
              status: f.get("status"),
              estimate,
              photo: photo?.size ? await read(photo) : null,
            });
            if (ok) {
              form.reset();
              toast("눈사람 상태를 최신화했어요!", "ok");
            }
          } catch {
            toast(
              "현장 사진을 읽지 못했어요. 다른 사진을 선택해 주세요.",
              "error",
            );
          } finally {
            setReporting(false);
          }
        }}
      >
        <p className="report-title">
          <Camera />
          {p.mine
            ? say("내 눈사람 상태 업데이트")
            : "지나가다 보셨나요? 현장 사진으로 상태 제보하기"}
        </p>
        {!p.mine && (
          <small>
            {say(
              "생존 중·녹는 중 제보는 눈사람 사진 확인 후 상태와 녹는 시각이 바로 최신화돼요.",
            )}
          </small>
        )}
        <select name="status" defaultValue={p.status}>
          {["생존 중", "녹는 중", "사라짐"].map((v) => (
            <option key={v} value={v}>
              {say(v)}
            </option>
          ))}
        </select>
        <input name="photo" type="file" accept="image/*" required={!p.mine} />
        <button className="soft" disabled={reporting}>
          {reporting
            ? "확인 및 저장 중…"
            : p.mine
              ? "상태 기록하기"
              : "현장 상태 제보하기"}
        </button>
      </form>
      <h3>댓글 {p.replies}</h3>
      {p.comments.map((c) => (
        <p className="comment" key={c.id}>
          <b>{c.nickname}</b> {c.body}
        </p>
      ))}
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault();
          act("comment", { body });
        }}
      >
        <input
          required
          maxLength="300"
          placeholder="댓글을 남겨보세요"
          value={body}
          onChange={(e) => type(e.target.value)}
        />
        <button className="primary">등록</button>
      </form>
    </div>
  );
}
