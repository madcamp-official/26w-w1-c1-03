ALTER TABLE photos ADD COLUMN reference_id smallint CHECK (reference_id BETWEEN 0 AND 5);
