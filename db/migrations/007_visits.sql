-- 방문 기록: 실제로 눈사람을 보러 다녀간 사용자의 발자국(1인 1회)
CREATE TABLE IF NOT EXISTS visits (
  snowman_id BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (snowman_id, user_id)
);

CREATE INDEX IF NOT EXISTS visits_user_idx ON visits (user_id, created_at DESC);
