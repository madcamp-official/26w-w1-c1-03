-- 개발용 예시 데이터. 실제 사용자나 실제 눈사람이 아닙니다.
-- 여러 번 실행해도 예시 데이터만 지우고 다시 넣습니다.
DELETE FROM users WHERE kakao_id LIKE 'sample-%';

INSERT INTO users (kakao_id, nickname) VALUES
  ('sample-1', '예시 눈송이'),
  ('sample-2', '예시 당근코'),('sample-3','예시 겨울숲'),('sample-4','예시 노을'),('sample-5','예시 한강'),('sample-6','예시 첫눈');

INSERT INTO snowmen
  (user_id, name, description, is_maker, source, latitude, longitude, location_source, sido, sigungu, height_cm, status, made_at)
SELECT u.id, v.name, v.description, v.is_maker, v.source, v.latitude, v.longitude, v.location_source, v.sido, v.sigungu, v.height_cm, v.status, now() - v.age
FROM (VALUES
  ('sample-6','첫눈이','한라산의 예시 눈사람',false,'upload',33.4,126.53,'manual','제주특별자치도','제주시',40,'gone',interval '4 days'),
  ('sample-5','한강이','강가의 예시 눈사람',true,'upload',37.53,126.93,'manual','서울특별시','영등포구',70,'alive',interval '2 hours'),
  ('sample-4','노을이','해변의 예시 눈사람',false,'upload',35.16,129.16,'manual','부산광역시','해운대구',40,'melting',interval '1 day'),
  ('sample-3','숲속의 눈송이','숲속의 예시 눈사람',true,'upload',37.68,128.73,'manual','강원특별자치도','평창군',90,'alive',interval '4 hours'),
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

-- 첫눈이의 예시 예측값은 만든 다음 날 오후 2시 30분(한국 시간)입니다.
INSERT INTO survival_predictions (snowman_id, predicted_gone_at, model_version)
SELECT s.id, ((s.made_at AT TIME ZONE 'Asia/Seoul')::date + 1 + TIME '14:30') AT TIME ZONE 'Asia/Seoul', 'sample'
FROM snowmen s JOIN users u ON u.id = s.user_id
WHERE u.kakao_id = 'sample-6' AND s.name = '첫눈이' AND s.status = 'gone'
  AND NOT EXISTS (SELECT 1 FROM survival_predictions p WHERE p.snowman_id = s.id);

-- 여름 예시 모래성
INSERT INTO snowmen
  (user_id, name, description, is_maker, source, latitude, longitude, location_source, sido, sigungu, height_cm, status, made_at, season, shore)
SELECT u.id, v.name, v.description, v.is_maker, 'upload', v.latitude, v.longitude, 'manual', v.sido, v.sigungu, v.height_cm, v.status, now() - v.age, 'summer', v.shore::jsonb
FROM (VALUES
  ('sample-6','스르륵','협재의 예시 모래성',false,33.39,126.24,'제주특별자치도','제주시',30,'gone',interval '1 day','{"wet":1,"face":"joy"}'),
  ('sample-5','첨벙이','만성리의 예시 모래성',false,34.77,127.75,'전라남도','여수시',35,'melting',interval '5 hours','{"wet":0,"face":"love"}'),
  ('sample-4','삐뚤이','을왕리의 예시 모래성',true,37.45,126.37,'인천광역시','중구',50,'alive',interval '1 hour','{"wet":1,"face":"sulk"}'),
  ('sample-3','퐁당이','영일대의 예시 모래성',true,36.06,129.38,'경상북도','포항시',60,'alive',interval '1 hour','{"wet":2,"face":"joy"}'),
  ('sample-2','버킷경','경포의 예시 모래성',false,37.81,128.91,'강원특별자치도','강릉시',40,'alive',interval '2 hours','{"wet":2,"face":"blank"}'),
  ('sample-1','성벽이','만리포의 예시 모래성',true,36.79,126.14,'충청남도','태안군',45,'alive',interval '40 minutes','{"wet":1,"face":"hello"}'),
  ('sample-6','철벽이','해운대의 예시 모래성',true,35.16,129.16,'부산광역시','해운대구',70,'alive',interval '30 minutes','{"wet":0,"face":"love"}')
) AS v (kakao_id, name, description, is_maker, latitude, longitude, sido, sigungu, height_cm, status, age, shore)
JOIN users u ON u.kakao_id = v.kakao_id;

-- 스르륵의 예시 예측값은 만든 지 4시간 뒤입니다.
INSERT INTO survival_predictions (snowman_id, predicted_gone_at, model_version)
SELECT s.id, s.made_at + interval '4 hours', 'sample'
FROM snowmen s JOIN users u ON u.id = s.user_id
WHERE u.kakao_id = 'sample-6' AND s.name = '스르륵' AND s.status = 'gone' AND s.season = 'summer'
  AND NOT EXISTS (SELECT 1 FROM survival_predictions p WHERE p.snowman_id = s.id);
