-- 실사 사진이 포함된 겨울(Snowlog)·여름(Sandlog) 초기 덤프 게시물 (중복 실행 안전)
-- 사진은 public/samples/*.jpg(Wikimedia Commons CC0/Public domain/CC BY)에서 제공합니다.

-- 기존 사진 없는 가짜 예시 계정(sample-*) 및 게시물 정리
DELETE FROM users WHERE kakao_id LIKE 'sample-%';

INSERT INTO users (kakao_id, nickname) VALUES
  ('dump-winter-1', '눈꽃산책'),
  ('dump-winter-2', '호숫가눈사람'),
  ('dump-winter-3', '목도리요정'),
  ('dump-winter-4', '골목길작가'),
  ('dump-winter-5', '포근한겨울'),
  ('dump-winter-6', '공원지킴이'),
  ('dump-summer-1', '파도건축가'),
  ('dump-summer-2', '모래성왕국'),
  ('dump-summer-3', '조개줍는날'),
  ('dump-summer-4', '해변디자이너'),
  ('dump-summer-5', '밀물탐험대'),
  ('dump-summer-6', '바다성주')
ON CONFLICT (kakao_id) DO NOTHING;

-- 1. 겨울 눈사람 덤프 (6개)
WITH winter_data AS (
  SELECT * FROM (VALUES
    ('dump-winter-1', '동글눈뭉치', '방금 내린 뽀송한 눈으로 동글동글 굴려 만든 아기 눈사람이에요!', true, 37.5512, 126.9882, '서울특별시', '용산구', 45, 'normal', 'alive', interval '2 hours', 0.6, '둥근형', '/samples/snow-1.jpg', '{"body":"mini","mood":"smile","eyes":"dot","mouth":"line","nose":"none","hat":"none","scarf":"none","arms":"none","buttons":0}'::jsonb),
    ('dump-winter-2', '양지나들이', '햇살 가득한 들판 한가운데 나뭇가지 팔을 쭉 벌리고 서 있어요.', true, 37.8813, 127.7298, '강원특별자치도', '춘천시', 85, 'normal', 'alive', interval '5 hours', 1.0, '둥근형', '/samples/snow-2.jpg', '{"body":"round","mood":"calm","eyes":"coal","mouth":"coal","nose":"stick","hat":"none","scarf":"none","arms":"twig","buttons":2}'::jsonb),
    ('dump-winter-3', '솔잎장군', '얼어붙은 호숫가에서 솔가지 팔이랑 솔방울 단추까지 야무지게 달아줬어요!', true, 37.7519, 128.8761, '강원특별자치도', '강릉시', 120, 'hard', 'alive', interval '4 hours', 0.6, '둥근형', '/samples/snow-3.jpg', '{"body":"three","mood":"smug","eyes":"coal","mouth":"none","nose":"stick","hat":"none","scarf":"none","arms":"twig","buttons":3}'::jsonb),
    ('dump-winter-4', '골목꼬마', '출근길에 골목 어귀에서 마주친 귀여운 미니 눈사람이에요.', false, 36.3504, 127.3845, '대전광역시', '서구', 35, 'soft', 'melting', interval '8 hours', 1.0, '둥근형', '/samples/snow-4.jpg', '{"body":"mini","mood":"blank","eyes":"dot","mouth":"none","nose":"none","hat":"none","scarf":"none","arms":"none","buttons":0}'::jsonb),
    ('dump-winter-5', '별쿠키산타', '빨간 털모자에 초록 목도리, 별 쿠키까지 들고 있는 겨울 마스코트!', true, 35.8242, 127.1480, '전북특별자치도', '전주시', 30, 'hard', 'alive', interval '1 hour', 0.3, '둥근형', '/samples/snow-5.jpg', '{"body":"round","mood":"bliss","eyes":"dot","mouth":"coal","nose":"carrot","hat":"beanie","hatColor":"red","scarf":"green","arms":"none","buttons":3}'::jsonb),
    ('dump-winter-6', '잔디밭안녕', '따뜻한 오후 햇살을 이기지 못하고 공원 잔디 위에서 슬슬 녹고 있어요.', false, 37.5172, 127.0473, '서울특별시', '강남구', 75, 'soft', 'melting', interval '18 hours', 1.0, '둥근형', '/samples/snow-6.jpg', '{"body":"wide","mood":"cry","eyes":"coal","mouth":"line","nose":"none","hat":"none","scarf":"none","arms":"none","buttons":1}'::jsonb)
  ) AS v(kakao_id, name, description, is_maker, lat, lng, sido, sigungu, height_cm, hardness, status, age, sun, shape, image_url, traits)
),
inserted_winter AS (
  INSERT INTO snowmen (user_id, name, description, is_maker, source, latitude, longitude, location_source, location_visibility, sido, sigungu, height_cm, snow_hardness, status, made_at, sun, shape, season)
  SELECT u.id, v.name, v.description, v.is_maker, 'upload', v.lat, v.lng, 'manual', 'approximate', v.sido, v.sigungu, v.height_cm, v.hardness, v.status, now() - v.age, v.sun, v.shape, 'winter'
  FROM winter_data v
  JOIN users u ON u.kakao_id = v.kakao_id
  WHERE NOT EXISTS (SELECT 1 FROM snowmen s WHERE s.user_id = u.id AND s.name = v.name)
  RETURNING id, user_id, name
)
INSERT INTO photos (snowman_id, image_url, traits)
SELECT iw.id, v.image_url, v.traits
FROM inserted_winter iw
JOIN users u ON u.id = iw.user_id
JOIN winter_data v ON v.kakao_id = u.kakao_id AND v.name = iw.name;

-- 2. 여름 모래성 덤프 (6개)
WITH summer_data AS (
  SELECT * FROM (VALUES
    ('dump-summer-1', '파도앞뾰족성', '하얀 파도가 바로 앞까지 밀려오는 자리에 뾰족한 탑을 쌓아 올렸어요!', true, 35.1587, 129.1604, '부산광역시', '해운대구', 55, 'alive', interval '1 hour', '/samples/sand-1.jpg', '{"wet":1,"face":"hello","nose":"pebble"}'::jsonb),
    ('dump-summer-2', '푸른바다왕궁', '몇 시간 동안 탑이랑 성벽까지 정교하게 조각한 초대형 모래 왕국!', true, 37.8058, 128.9074, '강원특별자치도', '강릉시', 140, 'alive', interval '2 hours', '/samples/sand-2.jpg', '{"wet":2,"face":"joy","nose":"conch"}'::jsonb),
    ('dump-summer-3', '조개이빨친구', '조약돌 눈이랑 조개껍데기 이빨로 장난꾸러기 얼굴을 꾸며줬어요~', true, 33.3942, 126.2397, '제주특별자치도', '제주시', 45, 'alive', interval '3 hours', '/samples/sand-3.jpg', '{"wet":1,"face":"sulk","nose":"clam"}'::jsonb),
    ('dump-summer-4', '체리탑성채', '벽돌 무늬까지 하나하나 새기고 꼭대기에 빨간 체리 사탕을 꽂았어요!', true, 35.1532, 129.1186, '부산광역시', '수영구', 70, 'alive', interval '90 minutes', '/samples/sand-4.jpg', '{"wet":2,"face":"love","nose":"cherry"}'::jsonb),
    ('dump-summer-5', '해자물길성', '바닷물이 해자 안으로 슬쩍 들어오기 시작해서 금방 무너질 것 같아요!', false, 37.4469, 126.3724, '인천광역시', '중구', 35, 'melting', interval '4 hours', '/samples/sand-5.jpg', '{"wet":0,"face":"shock","nose":"clam"}'::jsonb),
    ('dump-summer-6', '동그란방어성', '파도를 막으려고 둥근 성벽을 두 겹으로 둘러놓은 튼튼한 모래 요새예요.', true, 38.1905, 128.6033, '강원특별자치도', '속초시', 50, 'alive', interval '50 minutes', '/samples/sand-6.jpg', '{"wet":1,"face":"joy","nose":"starfish"}'::jsonb)
  ) AS v(kakao_id, name, description, is_maker, lat, lng, sido, sigungu, height_cm, status, age, image_url, shore)
),
inserted_summer AS (
  INSERT INTO snowmen (user_id, name, description, is_maker, source, latitude, longitude, location_source, location_visibility, sido, sigungu, height_cm, status, made_at, season, shore)
  SELECT u.id, v.name, v.description, v.is_maker, 'upload', v.lat, v.lng, 'manual', 'approximate', v.sido, v.sigungu, v.height_cm, v.status, now() - v.age, 'summer', v.shore
  FROM summer_data v
  JOIN users u ON u.kakao_id = v.kakao_id
  WHERE NOT EXISTS (SELECT 1 FROM snowmen s WHERE s.user_id = u.id AND s.name = v.name)
  RETURNING id, user_id, name
)
INSERT INTO photos (snowman_id, image_url)
SELECT isum.id, v.image_url
FROM inserted_summer isum
JOIN users u ON u.id = isum.user_id
JOIN summer_data v ON v.kakao_id = u.kakao_id AND v.name = isum.name;

-- 3. 인기 순위와 상세 기록이 풍성해 보이도록 초기 좋아요·방문·댓글 추가 (중복 안전)
INSERT INTO likes (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id IN ('dump-winter-1', 'dump-winter-2', 'dump-winter-4')
WHERE owner.kakao_id = 'dump-winter-5' AND s.name = '별쿠키산타' AND u.id <> owner.id
ON CONFLICT DO NOTHING;

INSERT INTO likes (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id IN ('dump-winter-1', 'dump-winter-5')
WHERE owner.kakao_id = 'dump-winter-3' AND s.name = '솔잎장군' AND u.id <> owner.id
ON CONFLICT DO NOTHING;

INSERT INTO visits (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id IN ('dump-winter-2', 'dump-winter-4')
WHERE owner.kakao_id = 'dump-winter-5' AND s.name = '별쿠키산타' AND u.id <> owner.id
ON CONFLICT DO NOTHING;

INSERT INTO likes (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id IN ('dump-summer-1', 'dump-summer-3', 'dump-summer-6')
WHERE owner.kakao_id = 'dump-summer-2' AND s.name = '푸른바다왕궁' AND u.id <> owner.id
ON CONFLICT DO NOTHING;

INSERT INTO visits (snowman_id, user_id)
SELECT s.id, u.id
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id IN ('dump-summer-1', 'dump-summer-4')
WHERE owner.kakao_id = 'dump-summer-2' AND s.name = '푸른바다왕궁' AND u.id <> owner.id
ON CONFLICT DO NOTHING;

INSERT INTO comments (snowman_id, user_id, content)
SELECT s.id, u.id, '털모자랑 별 쿠키 디테일이 너무 귀여워요!'
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id = 'dump-winter-2'
WHERE owner.kakao_id = 'dump-winter-5' AND s.name = '별쿠키산타'
  AND NOT EXISTS (SELECT 1 FROM comments c WHERE c.snowman_id = s.id AND c.user_id = u.id);

INSERT INTO comments (snowman_id, user_id, content)
SELECT s.id, u.id, '와 진짜 성처럼 웅장해요! 파도 오기 전에 구경 가고 싶네요~'
FROM snowmen s
JOIN users owner ON owner.id = s.user_id
JOIN users u ON u.kakao_id = 'dump-summer-4'
WHERE owner.kakao_id = 'dump-summer-2' AND s.name = '푸른바다왕궁'
  AND NOT EXISTS (SELECT 1 FROM comments c WHERE c.snowman_id = s.id AND c.user_id = u.id);
