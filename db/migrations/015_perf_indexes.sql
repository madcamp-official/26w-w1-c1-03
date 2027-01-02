-- 자주 조회되는 사진·세션·알림·게시판 쿼리 성능 인덱스
CREATE INDEX IF NOT EXISTS photos_snowman_primary_idx
  ON photos (snowman_id, id DESC)
  WHERE status_log_id IS NULL;

CREATE INDEX IF NOT EXISTS photos_status_log_idx
  ON photos (status_log_id)
  WHERE status_log_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS sessions_expires_idx
  ON sessions (expires);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx
  ON sessions (user_id);

CREATE INDEX IF NOT EXISTS board_posts_user_idx
  ON board_posts (user_id, id DESC);

CREATE INDEX IF NOT EXISTS snowmen_season_status_idx
  ON snowmen (season, status, id DESC);
