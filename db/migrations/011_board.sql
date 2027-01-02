-- 공지사항 · Q&A · 컴플레인 소통 게시판 테이블 및 기본 안내 글 (중복 실행 안전)

CREATE TABLE IF NOT EXISTS board_posts (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT REFERENCES users (id) ON DELETE SET NULL,
  category   TEXT NOT NULL CHECK (category IN ('notice', 'qna', 'complaint')),
  title      TEXT NOT NULL,
  content    TEXT NOT NULL,
  pinned     BOOLEAN NOT NULL DEFAULT FALSE,
  resolved   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS board_replies (
  id         BIGSERIAL PRIMARY KEY,
  post_id    BIGINT NOT NULL REFERENCES board_posts (id) ON DELETE CASCADE,
  user_id    BIGINT REFERENCES users (id) ON DELETE SET NULL,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS board_posts_cat_idx
  ON board_posts (category, pinned DESC, id DESC);
CREATE INDEX IF NOT EXISTS board_replies_post_idx
  ON board_replies (post_id, id ASC);

-- 초기 안내 게시물 (게시판이 비어 있을 때만 1회 삽입)
INSERT INTO users (kakao_id, nickname)
VALUES ('system-admin', 'Snowlog 운영팀')
ON CONFLICT (kakao_id) DO NOTHING;

DO $$
DECLARE
  admin_id BIGINT;
  qna_id   BIGINT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM board_posts) THEN
    SELECT id INTO admin_id FROM users WHERE kakao_id = 'system-admin' LIMIT 1;

    INSERT INTO board_posts (user_id, category, title, content, pinned, resolved)
    VALUES
      (
        admin_id,
        'notice',
        'Snowlog · Sandlog 이용 안내',
        E'안녕하세요! 동네 눈사람과 바닷가 모래성을 함께 기록하는 Snowlog · Sandlog입니다.\n\n• 상단 로고를 누르면 겨울(Snowlog)과 여름(Sandlog)을 자유롭게 오갈 수 있어요.\n• 직접 찍은 사진과 위치를 남기면 날씨·물때를 바탕으로 녹거나 무너지는 시간을 계산해 줘요.\n• 상세 화면의 ‘폴라로이드 공유’에서 마스킹 테이프, 손글씨, 펜 그리기, 캐릭터 스티커로 꾸며 카톡·인스타에 바로 공유해 보세요!',
        TRUE,
        FALSE
      ),
      (
        admin_id,
        'notice',
        '위치 공개 범위 및 사진 업로드 에티켓',
        E'• 집 앞 등 민감한 장소라면 등록 시 위치 공개 범위를 ‘대략적 위치’로 선택해 주세요. 좌표가 둥글게 처리되어 안심하고 올릴 수 있어요.\n• 다른 사람의 얼굴이나 개인정보가 노출되지 않도록 사진 촬영 시 유의해 주세요.\n• 이미 녹거나 무너진 눈사람·모래성은 3일 뒤 자동으로 추억관으로 이동하며 지도에서는 보이지 않아요.',
        TRUE,
        FALSE
      );

    INSERT INTO board_posts (user_id, category, title, content, pinned, resolved)
    VALUES (
      admin_id,
      'qna',
      '녹는 시간과 파도가 닿는 시간은 어떻게 계산되나요?',
      E'카드 왼쪽 위 시계 배지랑 상세 화면에 나오는 예상 시간이 어떤 기준으로 계산되는지 궁금해요!',
      FALSE,
      TRUE
    )
    RETURNING id INTO qna_id;

    INSERT INTO board_replies (post_id, user_id, content)
    VALUES (
      qna_id,
      admin_id,
      E'겨울(Snowlog)은 해당 위치의 Open-Meteo 시간별 기온·일사량·바람·비·눈 예보에 눈사람 크기·단단함·햇빛 조건을 합쳐 시간별로 계산합니다.\n여름(Sandlog)은 주변 모래의 물기와 해변 물때 예보(국립해양조사원 API 및 조석 모델)를 바탕으로 다음 밀물이 닿는 시각을 예측해 드려요!'
    );

    INSERT INTO board_posts (user_id, category, title, content, pinned, resolved)
    VALUES (
      admin_id,
      'complaint',
      '불편한 점이나 오류를 발견하셨나요? 여기에 남겨주세요!',
      E'지도 위치 인식, 사진 업로드, 공유 기능, 화면 깨짐 등 사용하면서 불편했던 점이나 개선 아이디어를 ‘컴플레인’ 카테고리에 자유롭게 남겨 주세요.\n확인 후 빠르게 개선하고 댓글로 안내해 드리겠습니다.',
      FALSE,
      FALSE
    );
  END IF;
END $$;
