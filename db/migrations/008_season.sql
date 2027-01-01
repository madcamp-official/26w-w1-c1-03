-- 한 앱 안의 두 계절: winter는 눈사람(Snowlog), summer는 모래성(Sandlog)입니다.
-- 이미 있는 게시물은 모두 겨울로 남습니다.
ALTER TABLE snowmen
  ADD COLUMN season text NOT NULL DEFAULT 'winter' CHECK (season IN ('winter', 'summer')),
  -- 모래성에만 씁니다. wet: 찍을 때 옆 모래(0 젖음, 1 축축함, 2 마름), face: 고른 표정
  ADD COLUMN shore jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX snowmen_season_idx ON snowmen (season, id DESC);
