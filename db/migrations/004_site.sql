ALTER TABLE snowmen ADD COLUMN site jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE weather_cache ADD COLUMN conditions jsonb;
