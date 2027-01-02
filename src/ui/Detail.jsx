import MeltTime from "./MeltTime";
import { Melt, useForecast, summary } from "./Melt";
import SnowPhoto from "./Photo";
import React, { Suspense, lazy, useEffect, useRef, useState, useEffectEvent } from "react";
import {
  Heart,
  Share2,
  Link2,
  Camera,
  Footprints,
  LocateFixed,
  Navigation,
  Flag,
} from "lucide-react";
import { api, Picture, Badge, read, date, notify } from "./main";
import { consumePrefetchedJson, invalidatePrefetch } from "./prefetch";
import { locate } from "./locate";
import { toast } from "./toast";
import { Tide, tideSummary } from "./Tide";
import { say, season, summer } from "./season";

const SnowMap = lazy(() => import("./Map"));
const ShareStudio = lazy(() => import("./ShareStudio"));

const REPORT_REASONS = [
  "관련 없는 사진·스팸",
  "욕설·비방·불쾌한 내용",
  "개인정보 노출",
  "허위 위치·잘못된 정보",
  "기타",
];

function postUrl(id) {
  return location.origin + "/post/" + id;
}

export default function Detail({
  id,
  preview = null,
  me,
  close,
  login,
  edit,
  change,
  onLikeChange,
}) {
  const [p, set] = useState(() =>
      preview
        ? { comments: [], visitors: [], history: [], ...preview, _preview: true }
        : null,
    ),
    [body, type] = useState(""),
    [rev, reload] = useState(0),
    [forecastRev, reloadForecast] = useState(0),
    [likeBurst, setLikeBurst] = useState(0),
    [reporting, setReporting] = useState(false),
    [deleting, setDeleting] = useState(false),
    [confirmCommentId, setConfirmCommentId] = useState(null),
    [visitOpen, setVisitOpen] = useState(false),
    [pendingVisitPhoto, setPendingVisitPhoto] = useState(null),
    [shareOpen, setShareOpen] = useState(false),
    [shareSvg, setShareSvg] = useState(""),
    [verifying, setVerifying] = useState(""),
    [reportTarget, setReportTarget] = useState(null),
    [reportReason, setReportReason] = useState(REPORT_REASONS[0]),
    [reportDetail, setReportDetail] = useState(""),
    [submittingReport, setSubmittingReport] = useState(false),
    [now, setNow] = useState(() => Date.now());
  const reportBoxRef = useRef(null);
  const likeTargetRef = useRef(null);
  const likeSyncingRef = useRef(false);
  const likeSnapshotRef = useRef(null);
  useEffect(() => {
    if (reportTarget) {
      reportBoxRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [reportTarget]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);
  const path = "/posts/" + id;
  const dismiss = useEffectEvent(close),
    follow = useEffectEvent(change);
  useEffect(() => {
    let live = true;
    const prefetched = rev === 0 ? consumePrefetchedJson(path) : null;
    const load = prefetched
      ? prefetched.then((data) => data ?? api(path))
      : api(path);
    load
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
  const forecast = useForecast(id, forecastRev),
    estimate = summer() ? tideSummary(forecast) : summary(forecast);
  if (!p) return <p>불러오는 중…</p>;
  async function flushLike() {
    if (likeSyncingRef.current) return;
    likeSyncingRef.current = true;
    try {
      while (likeTargetRef.current !== null) {
        const desired = likeTargetRef.current;
        likeTargetRef.current = null;
        const res = await api(path + "/like", { liked: desired });
        invalidatePrefetch(path);
        // 최신 클릭이 더 들어오지 않은 경우에만 서버 확정값으로 동기화합니다.
        if (
          likeTargetRef.current === null &&
          res &&
          typeof res.hearts === "number"
        ) {
          const finalLiked = Boolean(res.liked);
          const finalHearts = res.hearts;
          set((cur) =>
            cur ? { ...cur, liked: finalLiked, hearts: finalHearts } : cur,
          );
          onLikeChange?.(p.id, finalLiked, finalHearts);
          likeSnapshotRef.current = null;
        }
      }
    } catch (e) {
      likeTargetRef.current = null;
      const snap = likeSnapshotRef.current;
      likeSnapshotRef.current = null;
      if (snap) {
        set((cur) =>
          cur ? { ...cur, liked: snap.liked, hearts: snap.hearts } : cur,
        );
        onLikeChange?.(p.id, snap.liked, snap.hearts);
      }
      notify(e);
    } finally {
      likeSyncingRef.current = false;
    }
  }
  function toggleLike() {
    if (!me.name) return login();
    const prevLiked = Boolean(p.liked);
    const prevHearts = Number(p.hearts) || 0;
    const nextLiked = !prevLiked;
    const nextHearts = Math.max(0, prevHearts + (nextLiked ? 1 : -1));
    if (!likeSnapshotRef.current) {
      likeSnapshotRef.current = { liked: prevLiked, hearts: prevHearts };
    }
    // 0ms 낙관적 업데이트: 클릭 즉시 하트 색상·숫자·애니메이션 반영
    set((cur) =>
      cur ? { ...cur, liked: nextLiked, hearts: nextHearts } : cur,
    );
    if (nextLiked) setLikeBurst((v) => v + 1);
    onLikeChange?.(p.id, nextLiked, nextHearts);
    likeTargetRef.current = nextLiked;
    void flushLike();
  }
  async function act(action, data) {
    if (!me.name) return login();
    try {
      const res = await api(path + "/" + action, data);
      invalidatePrefetch(path);
      if (action === "comment") {
        type("");
        toast("댓글을 남겼어요!", "ok");
      }
      if (action === "visit") {
        setVisitOpen(false);
        const cancelled = res?.visited === false || data.visited === false;
        toast(
          cancelled
            ? "방문 표시를 취소했어요."
            : data.method === "gps"
              ? "GPS 위치 인증으로 방문 도장을 찍었어요!"
              : "사진 인증으로 방문 도장을 찍었어요!",
          cancelled ? "info" : "ok",
        );
      }
      if (action === "history") {
        reloadForecast((x) => x + 1);
      }
      reload((x) => x + 1);
      return true;
    } catch (e) {
      notify(e);
      return false;
    }
  }
  async function removeComment(c) {
    try {
      await api(path + "/comment/" + c.id, {}, "DELETE");
      setConfirmCommentId(null);
      toast("댓글을 삭제했어요.", "ok");
      reload((x) => x + 1);
    } catch (e) {
      notify(e);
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
      await act("visit", { visited: true, method: "gps", lat, lng });
    } catch (e) {
      notify(e);
    } finally {
      setVerifying("");
    }
  }
  function pickVisitPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!me.name) return login();
    setPendingVisitPhoto(file);
  }
  async function confirmVisitPhoto() {
    if (!pendingVisitPhoto) return;
    if (!me.name) return login();
    setVerifying("photo");
    try {
      const photo = await read(pendingVisitPhoto);
      const ok = await act("visit", {
        visited: true,
        method: "photo",
        photo,
        consent: true,
      });
      if (ok) setPendingVisitPhoto(null);
    } catch (err) {
      notify(err);
    } finally {
      setVerifying("");
    }
  }
  async function submitAbuseReport(e) {
    e.preventDefault();
    if (!reportTarget) return;
    if (!me.name) return login();
    setSubmittingReport(true);
    try {
      await api("/reports", {
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        reason: reportReason,
        detail: reportDetail.trim(),
      });
      toast("신고가 접수되었어요. 매니저가 확인할게요.", "ok");
      setReportTarget(null);
      setReportDetail("");
    } catch (err) {
      notify(err);
    } finally {
      setSubmittingReport(false);
    }
  }
  function openReport(target) {
    if (!me.name) return login();
    setReportReason(REPORT_REASONS[0]);
    setReportDetail("");
    setReportTarget(target);
  }
  function openShare() {
    const svg = document.querySelector("article .cover svg");
    setShareSvg(svg ? svg.outerHTML : "");
    setShareOpen(true);
  }
  if (shareOpen) {
    return (
      <Suspense fallback={<p className="lazy-note">폴라로이드 꾸미기 여는 중…</p>}>
        <ShareStudio
          p={p}
          estimate={estimate}
          kakaoKey={me.map}
          fallbackSvg={shareSvg}
          onBack={() => setShareOpen(false)}
        />
      </Suspense>
    );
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
          <span className="note-sign">
            — {p.nickname}
            {p.authorManager && (
              <span className="manager-badge">매니저</span>
            )}
          </span>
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
          type="button"
          className={p.liked ? "like-btn liked" : "like-btn"}
          aria-label={"좋아요 " + p.hearts + "개"}
          aria-pressed={!!p.liked}
          onClick={toggleLike}
        >
          <Heart
            key={likeBurst}
            className={p.liked ? "liked heart-pop" : ""}
          />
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
        <button type="button" onClick={openShare}>
          <Share2 />
          폴라로이드 공유
        </button>
        <button type="button" onClick={copyLink}>
          <Link2 />
          링크 복사
        </button>
        {p.mine && !deleting && (
          <button onClick={() => edit(p)}>수정</button>
        )}
        {(p.mine || me.admin) && !deleting && (
          <button onClick={() => setDeleting(true)}>삭제</button>
        )}
        {!p.mine && (
          <button
            type="button"
            className="report-btn"
            onClick={() =>
              openReport({ type: "post", id: p.id, label: p.name })
            }
          >
            <Flag />
            신고
          </button>
        )}
      </div>
      {reportTarget && (
        <form
          ref={reportBoxRef}
          className="abuse-report-box"
          aria-label="신고 접수"
          onSubmit={submitAbuseReport}
        >
          <div className="abuse-report-head">
            <strong>
              <Flag /> {reportTarget.label} 신고
            </strong>
            <button
              type="button"
              className="visit-close"
              aria-label="신고 닫기"
              onClick={() => setReportTarget(null)}
            >
              ×
            </button>
          </div>
          <div className="abuse-reason-list" role="radiogroup" aria-label="신고 사유">
            {REPORT_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                className={reportReason === r ? "selected" : ""}
                onClick={() => setReportReason(r)}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={200}
            placeholder="추가 설명 (선택, 최대 200자)"
            value={reportDetail}
            onChange={(e) => setReportDetail(e.target.value)}
          />
          <div className="confirm-btns">
            <button
              type="submit"
              className="danger"
              disabled={submittingReport}
            >
              {submittingReport ? "접수 중…" : "신고 접수"}
            </button>
            <button
              type="button"
              onClick={() => setReportTarget(null)}
            >
              취소
            </button>
          </div>
        </form>
      )}
      {visitOpen && !p.visited && !visitClosed && (
        <section className="visit-verify" aria-label="방문 인증 방법 선택">
          <div className="visit-verify-head">
            <span>방문 도장 받기</span>
            <button
              type="button"
              disabled={!!verifying}
              className="visit-close"
              aria-label="닫기"
              onClick={() => {
                setPendingVisitPhoto(null);
                setVisitOpen(false);
              }}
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
                  onChange={pickVisitPhoto}
                />
              </label>
            )}
          </div>
          {pendingVisitPhoto && (
            <div className="confirm-bar" role="region" aria-label="방문 사진 전송 동의">
              <span>
                {say(
                  "등록 사진과 방금 고른 사진을 Google Gemini에 전송해 같은 눈사람인지 비교할까요? 인증 사진은 저장하지 않아요.",
                )}
              </span>
              <div className="confirm-btns">
                <button
                  type="button"
                  className="primary"
                  disabled={!!verifying}
                  onClick={confirmVisitPhoto}
                >
                  {verifying === "photo" ? "확인 중…" : "동의하고 인증"}
                </button>
                <button
                  type="button"
                  disabled={!!verifying}
                  onClick={() => setPendingVisitPhoto(null)}
                >
                  취소
                </button>
              </div>
            </div>
          )}
          {(!me.ai || !p.image) && (
            <small>
              {!p.image
                ? "비교할 원본 사진이 없어 GPS로만 인증할 수 있어요."
                : "현재 사진 인증을 사용할 수 없어요."}
            </small>
          )}
        </section>
      )}
      {(p.mine || me.admin) && deleting && (
        <div className="confirm-bar">
          <span>
            {p.mine ? "" : "관리자 권한으로 다른 사람의 "}
            게시물과 변화 기록을 모두 삭제할까요?
          </span>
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
      <Suspense fallback={<p className="lazy-note">지도를 불러오는 중…</p>}>
        <SnowMap pos={[p.lat, p.lng]} mark={p} />
      </Suspense>
      {p.status !== "사라짐" && Number.isFinite(+p.lat) && Number.isFinite(+p.lng) && (
        <div className="detail-directions">
          <div className="detail-directions-btns">
            <a
              className="dir-btn kakao"
              href={`https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.lat},${p.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation />
              카카오맵 길찾기
            </a>
            <a
              className="dir-btn naver"
              href={`https://map.naver.com/v5/directions/-/${p.lng},${p.lat},${encodeURIComponent(p.name)}/-/walk`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation />
              네이버지도 길찾기
            </a>
          </div>
          {p.visibility !== "exact" && (
            <small>대략적 위치(반경 약 1km) 기준으로 길찾기를 안내해요.</small>
          )}
        </div>
      )}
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
      {(p.history || []).map((h) => (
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
              toast(say("눈사람 상태를 최신화했어요!"), "ok");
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
      {p._preview && p.replies > 0 && (
        <p className="lazy-note">댓글을 불러오는 중…</p>
      )}
      {(p.comments || []).map((c) => (
        <p className="comment" key={c.id}>
          <b>
            {c.nickname}
            {c.manager && <span className="manager-badge">매니저</span>}
          </b>{" "}
          {c.body}
          <span className="comment-actions">
            {!c.mine && (
              <button
                type="button"
                className="comment-report"
                aria-label={c.nickname + " 님의 댓글 신고"}
                onClick={() =>
                  openReport({
                    type: "comment",
                    id: c.id,
                    label: `${c.nickname} 님의 댓글`,
                  })
                }
              >
                신고
              </button>
            )}
            {(me.admin || c.mine) &&
              (confirmCommentId === c.id ? (
                <>
                  <button
                    type="button"
                    className="comment-del"
                    onClick={() => removeComment(c)}
                  >
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    className="comment-report"
                    onClick={() => setConfirmCommentId(null)}
                  >
                    취소
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="comment-del"
                  aria-label={c.nickname + " 님의 댓글 삭제"}
                  onClick={() => setConfirmCommentId(c.id)}
                >
                  삭제
                </button>
              ))}
          </span>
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
