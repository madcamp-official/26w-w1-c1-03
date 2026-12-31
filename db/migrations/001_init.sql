-- 눈사람 지도 첫 번째 스키마 (PostgreSQL)
-- 이미 적용된 파일은 고치지 말고, 바꿀 내용은 002_*.sql 처럼 새 파일로 추가합니다.

-- 사용자: 카카오 로그인으로 가입한 사람
CREATE TABLE users (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kakao_id          TEXT NOT NULL UNIQUE,
  nickname          TEXT NOT NULL,
  profile_image_url TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 눈사람 게시물: 서비스의 중심 테이블
CREATE TABLE snowmen (
  id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id             BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  description         TEXT NOT NULL DEFAULT '',
  is_maker            BOOLEAN NOT NULL DEFAULT true,      -- true: 직접 만듦, false: 길에서 발견함
  source              TEXT NOT NULL CHECK (source IN ('camera', 'upload', 'instagram')),
  instagram_url       TEXT,
  latitude            DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude           DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location_source     TEXT NOT NULL CHECK (location_source IN ('gps', 'manual')),
  location_visibility TEXT NOT NULL DEFAULT 'exact' CHECK (location_visibility IN ('exact', 'approximate')),
  address             TEXT,
  sido                TEXT,                               -- 시/도 (예: 대전광역시)
  sigungu             TEXT,                               -- 시/군/구 (예: 유성구)
  height_cm           INTEGER CHECK (height_cm > 0),      -- 사용자가 입력하거나 고친 키
  snow_hardness       TEXT CHECK (snow_hardness IN ('soft', 'normal', 'hard')),
  status              TEXT NOT NULL DEFAULT 'alive' CHECK (status IN ('alive', 'melting', 'gone')),
  made_at             TIMESTAMPTZ NOT NULL,               -- 만들었거나 촬영한 시각
  gone_at             TIMESTAMPTZ,                        -- 실제로 사라진 것을 확인한 시각
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 인스타그램 게시물이면 URL이 꼭 있고, 아니면 URL이 없어야 함
  CHECK ((source = 'instagram') = (instagram_url IS NOT NULL))
);

CREATE INDEX snowmen_location_idx ON snowmen (latitude, longitude);   -- 지도 범위 검색
CREATE INDEX snowmen_created_at_idx ON snowmen (created_at DESC);     -- 최신순 피드
CREATE INDEX snowmen_region_idx ON snowmen (sido, sigungu);           -- 지역별 피드와 순위
CREATE INDEX snowmen_user_id_idx ON snowmen (user_id);                -- 마이페이지

-- 상태 기록: 다시 방문한 사람이 남기는 변화 과정
CREATE TABLE status_logs (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  snowman_id  BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  user_id     BIGINT REFERENCES users (id) ON DELETE SET NULL,
  status      TEXT NOT NULL CHECK (status IN ('alive', 'melting', 'gone')),
  note        TEXT NOT NULL DEFAULT '',
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX status_logs_snowman_idx ON status_logs (snowman_id, observed_at);

-- 사진: 파일은 외부 저장소에 두고 주소만 저장
CREATE TABLE photos (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  snowman_id    BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  status_log_id BIGINT REFERENCES status_logs (id) ON DELETE CASCADE,  -- 비어 있으면 처음 등록한 사진
  image_url     TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX photos_snowman_id_idx ON photos (snowman_id);

-- 댓글
CREATE TABLE comments (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  snowman_id BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  content    TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX comments_snowman_idx ON comments (snowman_id, created_at);

-- 좋아요: 두 값을 묶어 기본 키로 써서 한 사람이 한 번만 누를 수 있음
CREATE TABLE likes (
  snowman_id BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  user_id    BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (snowman_id, user_id)
);

CREATE INDEX likes_user_idx ON likes (user_id, created_at DESC);      -- 내가 좋아요한 목록

-- AI 이미지 분석 결과: 저장해 두고 다시 써서 AI 호출을 줄임
CREATE TABLE ai_analyses (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  snowman_id      BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  photo_id        BIGINT REFERENCES photos (id) ON DELETE SET NULL,
  height_cm       INTEGER CHECK (height_cm > 0),
  shape           TEXT,
  surroundings    TEXT,
  sun_exposure    TEXT CHECK (sun_exposure IN ('low', 'medium', 'high')),
  detected_status TEXT CHECK (detected_status IN ('alive', 'melting', 'gone')),
  raw_response    JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ai_analyses_snowman_idx ON ai_analyses (snowman_id, created_at DESC);

-- 예상 생존 시간: 날씨가 바뀔 때마다 새 줄로 쌓아 실제 결과와 비교
CREATE TABLE survival_predictions (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  snowman_id        BIGINT NOT NULL REFERENCES snowmen (id) ON DELETE CASCADE,
  predicted_gone_at TIMESTAMPTZ,                          -- 비어 있으면 예보 기간 안에는 녹지 않음
  model_version     TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX survival_predictions_snowman_idx ON survival_predictions (snowman_id, created_at DESC);

-- 기상 데이터 캐시: 좌표를 격자로 반올림해 가까운 눈사람끼리 같은 날씨를 씀
CREATE TABLE weather_cache (
  grid_lat         NUMERIC(5, 2) NOT NULL,
  grid_lng         NUMERIC(6, 2) NOT NULL,
  forecast_at      TIMESTAMPTZ NOT NULL,                  -- 이 날씨가 해당하는 시각
  temperature_c    REAL NOT NULL,
  solar_radiation  REAL,                                  -- 일사량 (W/m²)
  wind_speed_ms    REAL,                                  -- 풍속 (m/s)
  humidity_pct     REAL,                                  -- 습도 (%)
  precipitation_mm REAL,                                  -- 강수량 (mm)
  fetched_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (grid_lat, grid_lng, forecast_at)
);
