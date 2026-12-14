-- 출발을 결정한 시점의 점수(0~100)를 기록 화면에 보여주기 위해 저장한다. 이전 기록은 null.

alter table public.history_entries
  add column if not exists score integer check (score is null or (score >= 0 and score <= 100));
