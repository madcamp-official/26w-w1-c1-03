import React from "react";
import {
  Bell,
  Clock3,
  Footprints,
  Heart,
  MessageCircle,
  MessageSquareText,
} from "lucide-react";

function relTime(ts) {
  const diff = Math.max(0, Date.now() - Number(ts));
  const m = Math.floor(diff / 60000);
  if (m < 1) return "방금 전";
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 14) return `${d}일 전`;
  const dt = new Date(Number(ts));
  return `${dt.getMonth() + 1}.${dt.getDate()}`;
}

function describe(item) {
  if (item.kind === "like") {
    return {
      Icon: Heart,
      cls: "like",
      text: `${item.actor}님이 ‘${item.title}’에 좋아요를 눌렀어요.`,
    };
  }
  if (item.kind === "visit") {
    return {
      Icon: Footprints,
      cls: "visit",
      text: `${item.actor}님이 ‘${item.title}’ 방문 도장을 찍었어요!`,
    };
  }
  if (item.kind === "comment") {
    return {
      Icon: MessageCircle,
      cls: "comment",
      text: `${item.actor}님이 ‘${item.title}’에 댓글을 남겼어요.`,
    };
  }
  if (item.kind === "status") {
    return {
      Icon: Clock3,
      cls: "status",
      text: `${item.actor}님이 ‘${item.title}’ 상태를 ‘${item.preview}’으로 제보했어요.`,
    };
  }
  return {
    Icon: MessageSquareText,
    cls: "board",
    text: `${item.actor}님이 게시판 글 ‘${item.title}’에 답변을 남겼어요.`,
  };
}

export default function NotificationsModal({
  items,
  lastSeen,
  onOpenPost,
  onOpenBoard,
}) {
  return (
    <div className="notif-modal">
      <div className="notif-head">
        <h2>
          <Bell /> 내 소식
        </h2>
        <small>최근 20건</small>
      </div>
      {!items.length ? (
        <div className="notif-empty">
          <p>아직 새로운 소식이 없어요.</p>
          <small>
            내가 올린 눈사람·모래성에 좋아요, 방문 도장, 댓글, 상태 제보가
            달리거나 게시판 글에 답변이 오면 여기에서 바로 확인할 수 있어요.
          </small>
        </div>
      ) : (
        <ul className="notif-list">
          {items.map((item, idx) => {
            const { Icon, cls, text } = describe(item);
            const unread = Number(item.created) > lastSeen;
            return (
              <li key={`${item.kind}-${item.target_id}-${item.created}-${idx}`}>
                <button
                  type="button"
                  className={"notif-item" + (unread ? " unread" : "")}
                  onClick={() => {
                    if (item.kind === "board_reply") {
                      onOpenBoard(Number(item.target_id));
                    } else {
                      onOpenPost(Number(item.target_id));
                    }
                  }}
                >
                  <span className={"notif-icon " + cls} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="notif-body">
                    <strong>{text}</strong>
                    {item.preview && item.kind !== "status" && (
                      <span className="notif-preview">“{item.preview}”</span>
                    )}
                    <time>{relTime(item.created)}</time>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
