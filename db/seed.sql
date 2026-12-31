-- 개발용 예시 데이터. 실제 사용자나 실제 눈사람이 아닙니다.
-- 여러 번 실행해도 예시 데이터만 지우고 다시 넣습니다.
DELETE FROM users WHERE kakao_id LIKE 'sample-%';

INSERT INTO users (kakao_id, nickname) VALUES
  ('sample-1', '예시 눈송이'),
  ('sample-2', '예시 당근코');

INSERT INTO snowmen
  (user_id, name, description, is_maker, source, latitude, longitude, location_source, sido, sigungu, height_cm, status, made_at)
SELECT u.id, v.name, v.description, v.is_maker, v.source, v.latitude, v.longitude, v.location_source, v.sido, v.sigungu, v.height_cm, v.status, now() - v.age
FROM (VALUES
  ('sample-1', '꽁꽁이', '첫눈으로 만든 예시 눈사람', true,  'camera', 36.3721, 127.3604, 'gps',    '대전광역시', '유성구', 60, 'alive',   interval '3 hours'),
  ('sample-2', '녹지마', '공원에서 발견한 예시 눈사람', false, 'upload', 37.5284, 126.9327, 'manual', '서울특별시', '영등포구', 90, 'melting', interval '1 day')
) AS v (kakao_id, name, description, is_maker, source, latitude, longitude, location_source, sido, sigungu, height_cm, status, age)
JOIN users u ON u.kakao_id = v.kakao_id;

INSERT INTO comments (snowman_id, user_id, content)
SELECT s.id, u.id, '너무 귀여워요!'
FROM snowmen s JOIN users u ON u.kakao_id = 'sample-2'
WHERE s.name = '꽁꽁이' AND s.user_id = (SELECT id FROM users WHERE kakao_id = 'sample-1');

INSERT INTO likes (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s JOIN users u ON u.kakao_id = 'sample-2'
WHERE s.name = '꽁꽁이' AND s.user_id = (SELECT id FROM users WHERE kakao_id = 'sample-1');
