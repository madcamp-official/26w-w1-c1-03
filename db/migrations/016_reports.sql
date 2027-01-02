-- 게시물·댓글 신고 테이블 (중복 실행 안전)
CREATE TABLE IF NOT EXISTS reports (
  id          BIGSERIAL PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment')),
  target_id   BIGINT NOT NULL,
  post_id     BIGINT REFERENCES snowmen (id) ON DELETE CASCADE,
  reporter_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reason      TEXT NOT NULL,
  detail      TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ,
  UNIQUE (target_type, target_id, reporter_id)
);

CREATE INDEX IF NOT EXISTS reports_status_idx
  ON reports (status, id DESC);
CREATE INDEX IF NOT EXISTS reports_target_idx
  ON reports (target_type, target_id);
