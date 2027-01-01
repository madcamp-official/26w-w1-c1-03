-- 사진에서 읽거나 작성자가 고른 캐릭터 특징. 비어 있으면 기존 일러스트를 씁니다.
ALTER TABLE photos ADD COLUMN traits jsonb;
