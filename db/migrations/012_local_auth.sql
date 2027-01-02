-- 아이디/비밀번호 자체 회원가입·로그인 및 게스트 계정 전환 지원 (중복 실행 안전)

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS username TEXT,
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx
  ON users (lower(username))
  WHERE username IS NOT NULL;
