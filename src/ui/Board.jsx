import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Megaphone,
  MessageCircle,
  MessageSquareWarning,
  Pencil,
  Pin,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "./toast";
import { consumePrefetchedJson, invalidatePrefetch } from "./prefetch";

const CATEGORIES = [
  { id: "all", label: "전체" },
  {
    id: "notice",
    label: "공지사항",
    short: "공지",
    Icon: Megaphone,
    titlePlaceholder: "공지 제목을 입력하세요",
    contentPlaceholder: "모두에게 알릴 공지 내용을 적어 주세요.",
  },
  {
    id: "qna",
    label: "Q&A",
    short: "Q&A",
    Icon: HelpCircle,
    titlePlaceholder: "궁금한 점을 한 줄로 적어 주세요",
    contentPlaceholder: "사용 방법이나 궁금한 내용을 편하게 질문해 주세요.",
    resolvedLabel: "답변 완료",
  },
  {
    id: "complaint",
    label: "컴플레인",
    short: "컴플레인",
    Icon: MessageSquareWarning,
    titlePlaceholder: "불편했던 점이나 오류 제목을 적어 주세요",
    contentPlaceholder:
      "발생한 문제, 사용 기기(안드로이드/아이폰/PC), 개선 아이디어를 적어 주시면 빠르게 확인하겠습니다.",
    resolvedLabel: "처리 완료",
  },
];

const CAT_MAP = Object.fromEntries(
  CATEGORIES.filter((c) => c.id !== "all").map((c) => [c.id, c]),
);

async function boardApi(path, body, method = "POST") {
  const r = await fetch(
    "/api" + path,
    body !== undefined
      ? {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : method !== "GET"
        ? { method }
        : {},
  );
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "요청을 처리하지 못했어요.");
  return data;
}

function formatDate(ts) {
  const d = new Date(+ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}.${m}.${day} ${hh}:${mm}`;
}

export default function Board({
  me,
  login,
  initialPostId = null,
  onSelectPost,
}) {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rev, setRev] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const selectedIdRef = useRef(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState(null); // null | { id?, category, title, content }
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const detailSeqRef = useRef(0);

  useEffect(() => {
    const q = search.trim();
    const t = setTimeout(() => setQuery(q), q ? 180 : 0);
    return () => clearTimeout(t);
  }, [search]);

  const loadList = useCallback(() => {
    invalidatePrefetch("/board");
    setRev((v) => v + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    const sp = new URLSearchParams();
    if (category !== "all") sp.set("category", category);
    if (query) sp.set("q", query);
    const urlPath = "/board" + (sp.toString() ? "?" + sp.toString() : "");
    const prefetched = rev === 0 ? consumePrefetchedJson(urlPath) : null;
    const req = prefetched
      ? prefetched.then((d) => d ?? boardApi(urlPath, undefined, "GET"))
      : boardApi(urlPath, undefined, "GET");
    req
      .then((data) => {
        if (!alive) return;
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((e) => {
        if (!alive) return;
        toast(e.message, "error");
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [category, query, rev]);

  const openDetail = useCallback(
    async (id, { syncUrl = true } = {}) => {
      const seq = ++detailSeqRef.current;
      selectedIdRef.current = id;
      setSelectedId(id);
      setEditing(null);
      setConfirmDeleteId(null);
      setDetailLoading(true);
      if (syncUrl) onSelectPost?.(id);
      try {
        const data = await boardApi(`/board/${id}`, undefined, "GET");
        if (detailSeqRef.current !== seq) return;
        setDetail(data);
      } catch (e) {
        if (detailSeqRef.current !== seq) return;
        toast(e.message, "error");
        selectedIdRef.current = null;
        setSelectedId(null);
        if (syncUrl) onSelectPost?.(null);
      } finally {
        if (detailSeqRef.current === seq) setDetailLoading(false);
      }
    },
    [onSelectPost],
  );

  // URL/뒤로가기(popstate)로 전달된 initialPostId와 동기화합니다.
  useEffect(() => {
    const t = setTimeout(() => {
      if (initialPostId && initialPostId !== selectedIdRef.current) {
        openDetail(initialPostId, { syncUrl: false });
      } else if (!initialPostId && selectedIdRef.current) {
        selectedIdRef.current = null;
        setSelectedId(null);
        setDetail(null);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [initialPostId, openDetail]);

  function startWrite() {
    if (!me?.name) {
      login();
      return;
    }
    selectedIdRef.current = null;
    setSelectedId(null);
    setDetail(null);
    onSelectPost?.(null);
    const defaultCat =
      category === "all" || (category === "notice" && !me?.admin)
        ? "qna"
        : category;
    setEditing({
      category: defaultCat,
      title: "",
      content: "",
      pinned: Boolean(me?.admin && defaultCat === "notice"),
    });
  }

  function startEdit(post) {
    setEditing({
      id: post.id,
      category: post.category,
      title: post.title,
      content: post.content,
      pinned: Boolean(post.pinned),
    });
  }

  async function submitPost(e) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      toast("제목을 입력해 주세요.", "error");
      return;
    }
    if (!editing.content.trim()) {
      toast("내용을 입력해 주세요.", "error");
      return;
    }
    setBusy(true);
    try {
      if (editing.id) {
        await boardApi(
          `/board/${editing.id}`,
          {
            category: editing.category,
            title: editing.title,
            content: editing.content,
            ...(me?.admin ? { pinned: Boolean(editing.pinned) } : {}),
          },
          "PUT",
        );
        toast("게시글을 수정했어요.", "ok");
        await loadList();
        await openDetail(editing.id);
      } else {
        const res = await boardApi(
          "/board",
          {
            category: editing.category,
            title: editing.title,
            content: editing.content,
            ...(me?.admin ? { pinned: Boolean(editing.pinned) } : {}),
          },
          "POST",
        );
        toast("게시글을 등록했어요!", "ok");
        setEditing(null);
        await loadList();
        if (res?.id) await openDetail(res.id);
      }
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function togglePinned(post) {
    setBusy(true);
    try {
      await boardApi(`/board/${post.id}`, { pinned: !post.pinned }, "PUT");
      toast(
        !post.pinned ? "게시글을 상단에 고정했어요." : "상단 고정을 해제했어요.",
        "ok",
      );
      await Promise.all([loadList(), openDetail(post.id)]);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleResolved(post) {
    setBusy(true);
    try {
      await boardApi(
        `/board/${post.id}`,
        { resolved: !post.resolved },
        "PUT",
      );
      toast(
        !post.resolved ? "완료 상태로 표시했어요." : "진행 중으로 변경했어요.",
        "ok",
      );
      await Promise.all([loadList(), openDetail(post.id)]);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(post) {
    setBusy(true);
    try {
      await boardApi(`/board/${post.id}`, undefined, "DELETE");
      toast("게시글을 삭제했어요.", "ok");
      selectedIdRef.current = null;
      setSelectedId(null);
      setDetail(null);
      setConfirmDeleteId(null);
      onSelectPost?.(null);
      await loadList();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function submitReply(e) {
    e.preventDefault();
    if (!me?.name) {
      login();
      return;
    }
    if (!detail || !replyText.trim()) return;
    setBusy(true);
    try {
      await boardApi(
        `/board/${detail.id}/reply`,
        { content: replyText.trim() },
        "POST",
      );
      setReplyText("");
      await Promise.all([loadList(), openDetail(detail.id)]);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function deleteReply(replyId) {
    if (!detail) return;
    setBusy(true);
    try {
      await boardApi(`/board/${detail.id}/reply/${replyId}`, undefined, "DELETE");
      await Promise.all([loadList(), openDetail(detail.id)]);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  // 1. 글쓰기 / 수정 화면
  if (editing) {
    const currentCat = CAT_MAP[editing.category] || CAT_MAP.qna;
    return (
      <section className="board-panel">
        <div className="board-detail-head">
          <button
            type="button"
            className="secondary"
            onClick={() => setEditing(null)}
          >
            <ArrowLeft />
            목록으로
          </button>
          <h3>{editing.id ? "게시글 수정" : "새 글 쓰기"}</h3>
        </div>

        <form className="board-form" onSubmit={submitPost}>
          <div className="board-cat-select" role="radiogroup" aria-label="분류 선택">
            {CATEGORIES.filter(
              (c) => c.id !== "all" && (c.id !== "notice" || me?.admin),
            ).map((c) => {
              const Icon = c.Icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={editing.category === c.id}
                  className={
                    "board-cat-option " +
                    c.id +
                    (editing.category === c.id ? " selected" : "")
                  }
                  onClick={() =>
                    setEditing((prev) => ({ ...prev, category: c.id }))
                  }
                >
                  <Icon />
                  {c.label}
                </button>
              );
            })}
          </div>

          <label>
            제목
            <input
              maxLength={120}
              placeholder={currentCat.titlePlaceholder}
              value={editing.title}
              onChange={(e) =>
                setEditing((prev) => ({ ...prev, title: e.target.value }))
              }
              required
            />
          </label>

          <label>
            내용
            <textarea
              rows={8}
              maxLength={2000}
              placeholder={currentCat.contentPlaceholder}
              value={editing.content}
              onChange={(e) =>
                setEditing((prev) => ({ ...prev, content: e.target.value }))
              }
              required
            />
          </label>

          {me?.admin && (
            <label className="board-pin-check">
              <input
                type="checkbox"
                checked={Boolean(editing.pinned)}
                onChange={(e) =>
                  setEditing((prev) => ({ ...prev, pinned: e.target.checked }))
                }
              />
              <Pin /> 게시판 상단에 고정하기
            </label>
          )}

          <div className="board-form-actions">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => setEditing(null)}
            >
              취소
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "저장 중…" : editing.id ? "수정 완료" : "등록하기"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  // 2. 게시글 상세 보기
  if (selectedId) {
    const cat = detail ? CAT_MAP[detail.category] : null;
    const CatIcon = cat?.Icon;
    return (
      <section className="board-panel">
        <div className="board-detail-head">
          <button
            type="button"
            className="secondary"
            onClick={() => {
              selectedIdRef.current = null;
              setSelectedId(null);
              setDetail(null);
              setConfirmDeleteId(null);
              onSelectPost?.(null);
            }}
          >
            <ArrowLeft />
            목록으로
          </button>
          {(detail?.mine || (detail && me?.admin)) && (
            <div className="board-owner-actions">
              {me?.admin && (
                <button
                  type="button"
                  className={detail.pinned ? "primary" : "secondary"}
                  disabled={busy}
                  onClick={() => togglePinned(detail)}
                >
                  <Pin />
                  {detail.pinned ? "고정 해제" : "상단 고정"}
                </button>
              )}
              {(detail.mine || me?.admin) && detail.category !== "notice" && (
                <button
                  type="button"
                  className={detail.resolved ? "secondary" : "primary"}
                  disabled={busy}
                  onClick={() => toggleResolved(detail)}
                >
                  <CheckCircle2 />
                  {detail.resolved
                    ? "완료 해제"
                    : cat?.resolvedLabel || "완료 표시"}
                </button>
              )}
              {detail.mine && (
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => startEdit(detail)}
                >
                  <Pencil />
                  수정
                </button>
              )}
              {confirmDeleteId === detail.id ? (
                <>
                  <button
                    type="button"
                    className="danger"
                    disabled={busy}
                    onClick={() => deletePost(detail)}
                  >
                    <Trash2 />
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={busy}
                    onClick={() => setConfirmDeleteId(null)}
                  >
                    취소
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="secondary board-del"
                  disabled={busy}
                  onClick={() => setConfirmDeleteId(detail.id)}
                >
                  <Trash2 />
                  삭제
                </button>
              )}
            </div>
          )}
        </div>

        {detailLoading || !detail ? (
          <p className="lazy-note">게시글을 불러오는 중…</p>
        ) : (
          <>
            <div className="board-detail-card">
              <div className="board-badges">
                {cat && (
                  <span className={"board-tag " + detail.category}>
                    {CatIcon && <CatIcon />}
                    {cat.label}
                  </span>
                )}
                {detail.pinned && (
                  <span className="board-tag is-pinned">
                    <Pin /> 고정
                  </span>
                )}
                {detail.resolved && cat?.resolvedLabel && (
                  <span className="board-tag resolved">
                    <CheckCircle2 /> {cat.resolvedLabel}
                  </span>
                )}
              </div>

              <h3 className="board-detail-title">{detail.title}</h3>
              <div className="board-meta">
                <strong>{detail.author}</strong>
                {detail.authorManager && (
                  <span className="manager-badge">매니저</span>
                )}
                <span>·</span>
                <time>{formatDate(detail.created)}</time>
              </div>
              <div className="board-body">{detail.content}</div>
            </div>

            <div className="board-replies">
              <h4>
                <MessageCircle /> 답변 · 댓글 {detail.replies?.length || 0}
              </h4>

              {detail.replies?.length ? (
                <ul className="board-reply-list">
                  {detail.replies.map((r) => (
                    <li key={r.id} className="board-reply-item">
                      <div className="board-reply-top">
                        <strong>{r.author}</strong>
                        {r.authorManager && (
                          <span className="manager-badge">매니저</span>
                        )}
                        <time>{formatDate(r.created)}</time>
                        {(r.mine || me?.admin) && (
                          <button
                            type="button"
                            className="board-reply-del"
                            disabled={busy}
                            onClick={() => deleteReply(r.id)}
                          >
                            삭제
                          </button>
                        )}
                      </div>
                      <p>{r.content}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="board-empty-reply">
                  아직 답변이나 댓글이 없어요. 첫 댓글을 남겨보세요!
                </p>
              )}

              <form className="board-reply-form" onSubmit={submitReply}>
                <textarea
                  rows={2}
                  maxLength={1000}
                  placeholder={
                    me?.name
                      ? "답변이나 의견을 남겨 주세요"
                      : "로그인(게스트 포함) 후 답변을 남길 수 있어요"
                  }
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button
                  type="submit"
                  className="primary"
                  disabled={busy || (me?.name && !replyText.trim())}
                >
                  <Send />
                  {me?.name ? "등록" : "로그인"}
                </button>
              </form>
            </div>
          </>
        )}
      </section>
    );
  }

  // 3. 목록 화면
  return (
    <section className="board-wrap">
      <div className="board-toolbar">
        <div className="filters board-filters" role="tablist" aria-label="게시판 분류">
          {CATEGORIES.map((c) => {
            const Icon = c.Icon;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={category === c.id}
                className={category === c.id ? "selected" : ""}
                onClick={() => setCategory(c.id)}
              >
                {Icon && <Icon />}
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="board-actions">
          <label className="search board-search">
            <Search />
            <input
              aria-label="게시글 검색"
              placeholder="제목·내용 검색"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <button type="button" className="primary" onClick={startWrite}>
            <Plus />
            글쓰기
          </button>
        </div>
      </div>

      {loading ? (
        <p className="lazy-note">게시판을 불러오는 중…</p>
      ) : posts.length === 0 ? (
        <div className="empty board-empty">
          <p>등록된 게시글이 아직 없어요.</p>
          <button type="button" className="primary" onClick={startWrite}>
            <Plus />첫 글 남겨보기
          </button>
        </div>
      ) : (
        <div className="board-list">
          {posts.map((post) => {
            const cat = CAT_MAP[post.category];
            const CatIcon = cat?.Icon;
            return (
              <button
                key={post.id}
                type="button"
                className={
                  "board-card" + (post.pinned ? " pinned" : "")
                }
                onClick={() => openDetail(post.id)}
              >
                <div className="board-card-top">
                  <div className="board-badges">
                    {cat && (
                      <span className={"board-tag " + post.category}>
                        {CatIcon && <CatIcon />}
                        {cat.short}
                      </span>
                    )}
                    {post.pinned && (
                      <span className="board-tag is-pinned">
                        <Pin /> 고정
                      </span>
                    )}
                    {post.resolved && cat?.resolvedLabel && (
                      <span className="board-tag resolved">
                        <CheckCircle2 /> {cat.resolvedLabel}
                      </span>
                    )}
                  </div>
                  <span className="board-reply-count">
                    <MessageCircle /> {post.replies || 0}
                  </span>
                </div>
                <strong className="board-card-title">{post.title}</strong>
                <p className="board-card-excerpt">{post.content}</p>
                <div className="board-meta">
                  <span>{post.author}</span>
                  {post.authorManager && (
                    <span className="manager-badge">매니저</span>
                  )}
                  <span>·</span>
                  <time>{formatDate(post.created)}</time>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
