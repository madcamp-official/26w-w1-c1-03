-- 꾸민 폴라로이드 공유 스냅샷: 공유 링크(OG 미리보기)가 꾸민 폴라로이드 이미지를 그대로 보여줍니다.
CREATE TABLE IF NOT EXISTS shares (
  code       TEXT PRIMARY KEY,
  snowman_id BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  image_url  TEXT NOT NULL,
  memo       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shares_snowman_idx ON shares (snowman_id);
