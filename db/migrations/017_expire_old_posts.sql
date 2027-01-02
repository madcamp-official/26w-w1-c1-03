-- 촬영·최근 관측 시각이 현실 생존 한계(겨울 30일, 여름 7일)를 한참 넘긴 과거 게시물을 자동으로 사라짐(추억관) 처리합니다.
UPDATE snowmen s
SET status = 'gone',
    gone_at = COALESCE(s.gone_at, s.made_at),
    updated_at = now()
WHERE s.status <> 'gone'
  AND NOT EXISTS (
    SELECT 1 FROM users u WHERE u.id = s.user_id AND u.kakao_id LIKE 'dump-%'
  )
  AND COALESCE(
    (SELECT MAX(l.observed_at) FROM status_logs l WHERE l.snowman_id = s.id),
    s.made_at
  ) < now() - CASE WHEN s.season = 'summer' THEN interval '7 days' ELSE interval '30 days' END;
