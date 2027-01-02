import React, { useEffect, useState } from "react";
import { ShieldAlert, ExternalLink, Trash2, CheckCircle2 } from "lucide-react";
import { api, date, notify } from "./main";
import { toast } from "./toast";

export default function ReportsModal({ onOpenPost, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("open");
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [rev, reload] = useState(0);

  useEffect(() => {
    let live = true;
    api("/reports")
      .then((data) => {
        if (live) setItems(Array.isArray(data) ? data : []);
      })
      .catch((e) => {
        if (live) notify(e);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [rev]);

  async function handleAction(r, { status, deleteTarget = false }) {
    setBusyId(r.id);
    try {
      await api(
        "/reports/" + r.id,
        { status, deleteTarget },
        "PATCH",
      );
      setConfirmDeleteId(null);
      toast(
        deleteTarget
          ? "대상을 삭제하고 신고를 처리했어요."
          : status === "dismissed"
            ? "신고를 기각 처리했어요."
            : "신고를 완료 처리했어요.",
        "ok",
      );
      reload((v) => v + 1);
      onChanged?.();
    } catch (e) {
      notify(e);
    } finally {
      setBusyId(null);
    }
  }

  const openItems = items.filter((i) => i.status === "open");
  const doneItems = items.filter((i) => i.status !== "open");
  const list = tab === "open" ? openItems : doneItems;

  return (
    <div className="reports-modal">
      <div className="reports-head">
        <h2>
          <ShieldAlert /> 신고 관리함
        </h2>
        <div className="reports-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "open"}
            className={tab === "open" ? "selected" : ""}
            onClick={() => setTab("open")}
          >
            미처리 ({openItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "done"}
            className={tab === "done" ? "selected" : ""}
            onClick={() => setTab("done")}
          >
            처리 완료 ({doneItems.length})
          </button>
        </div>
      </div>

      {loading ? (
        <p className="lazy-note">신고 내역을 불러오는 중…</p>
      ) : !list.length ? (
        <p className="notif-empty">
          {tab === "open"
            ? "처리할 미확인 신고가 없어요!"
            : "처리 완료된 신고 내역이 아직 없어요."}
        </p>
      ) : (
        <ul className="reports-list">
          {list.map((r) => (
            <li key={r.id} className="report-card">
              <div className="report-card-meta">
                <span className={"report-type " + r.target_type}>
                  {r.target_type === "post" ? "게시물" : "댓글"}
                </span>
                <span className="report-reason">{r.reason}</span>
                {r.status !== "open" && (
                  <span className="report-done-tag">
                    {r.status === "dismissed" ? "기각됨" : "처리 완료"}
                  </span>
                )}
              </div>

              <div className="report-target-preview">
                <strong>
                  {r.post_name || `(삭제된 게시물 #${r.post_id ?? r.target_id})`}
                </strong>
                {r.post_area && <small>{r.post_area}</small>}
                {r.target_type === "comment" && (
                  <p className="report-comment-quote">
                    “{r.comment_body || "이미 삭제된 댓글"}”
                    {r.comment_author && <span> — {r.comment_author}</span>}
                  </p>
                )}
              </div>

              {r.detail && <p className="report-detail">사유 메모: {r.detail}</p>}

              <div className="report-card-foot">
                <small>
                  신고자 {r.reporter_name} · {date(r.created)}
                </small>
                <div className="report-card-actions">
                  {r.post_id && r.post_name && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(r.post_id)}
                    >
                      <ExternalLink /> 글 보기
                    </button>
                  )}
                  {r.status === "open" &&
                    (confirmDeleteId === r.id ? (
                      <>
                        <button
                          type="button"
                          className="danger"
                          disabled={busyId === r.id}
                          onClick={() =>
                            handleAction(r, {
                              status: "resolved",
                              deleteTarget: true,
                            })
                          }
                        >
                          <Trash2 /> 정말 삭제
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          취소
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="danger"
                          disabled={busyId === r.id}
                          onClick={() => setConfirmDeleteId(r.id)}
                        >
                          <Trash2 /> 대상 삭제
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() =>
                            handleAction(r, {
                              status: "dismissed",
                              deleteTarget: false,
                            })
                          }
                        >
                          <CheckCircle2 /> 기각
                        </button>
                      </>
                    ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
