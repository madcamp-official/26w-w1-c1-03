CREATE TABLE sessions (
 token uuid PRIMARY KEY, user_id bigint NOT NULL REFERENCES users ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now()+interval '7 days'
);
ALTER TABLE snowmen ADD COLUMN sun real NOT NULL DEFAULT 1 CHECK(sun BETWEEN 0.2 AND 1),
 ADD COLUMN shape text NOT NULL DEFAULT '둥근형';
CREATE VIEW feed AS
SELECT s.id,s.user_id,s.name,s.description intro,
 CASE WHEN is_maker THEN 'made' ELSE 'found' END maker,
 s.source, s.location_visibility visibility, s.location_source='gps' gps,
 coalesce(address, concat_ws(' ',sido,sigungu)) area, latitude lat,longitude lng,
 coalesce(height_cm,60) size, CASE snow_hardness WHEN 'hard' THEN 1.4 WHEN 'soft' THEN 0.7 ELSE 1 END::float density,
 sun,shape,CASE status WHEN 'alive' THEN '생존 중' WHEN 'melting' THEN '녹는 중' ELSE '사라짐' END status,
 (extract(epoch from made_at)*1000)::bigint taken, (extract(epoch from s.created_at)*1000)::bigint created,
 (extract(epoch from coalesce((select max(observed_at) from status_logs where snowman_id=s.id),made_at))*1000)::bigint observed,
 coalesce(instagram_url,'') instagram, u.nickname,
 CASE u.kakao_id WHEN 'sample-1' THEN 0 WHEN 'sample-2' THEN 1 WHEN 'sample-4' THEN 3 WHEN 'sample-5' THEN 4 WHEN 'sample-6' THEN 5 ELSE 2 END sample,
 exists(select from photos where snowman_id=s.id and status_log_id is null) image,
 (select count(*)::int from likes where snowman_id=s.id) hearts,
 (select count(*)::int from comments where snowman_id=s.id) replies
FROM snowmen s JOIN users u ON u.id=s.user_id;
