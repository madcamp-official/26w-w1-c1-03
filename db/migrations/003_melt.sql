ALTER TABLE snowmen ADD COLUMN diameter_cm integer CHECK (diameter_cm BETWEEN 1 AND 500);
ALTER TABLE weather_cache ADD COLUMN rain_mm real, ADD COLUMN snowfall_cm real;
ALTER TABLE survival_predictions ADD COLUMN weather_at timestamptz;
CREATE INDEX prediction_weather_idx ON survival_predictions(snowman_id,weather_at);
