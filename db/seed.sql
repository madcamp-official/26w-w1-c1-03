-- 개발용 예시 데이터: 사진 없는 가짜 예시 계정(sample-*)을 정리합니다.
-- 실사 사진이 포함된 초기 덤프 데이터는 db/migrations/009_photo_dumps.sql에서 자동으로 적용됩니다.
DELETE FROM users WHERE kakao_id LIKE 'sample-%';
