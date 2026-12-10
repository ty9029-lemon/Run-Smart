-- 웹 푸시 알림: 기기 구독과 알림 예약 (Supabase 익명 로그인 + RLS)

create table public.push_subscriptions (
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint    text not null,
  p256dh_key  text not null,
  auth_key    text not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, endpoint)
);

create table public.reminders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint    text not null,
  activity    text not null,
  hour        smallint not null check (hour between 0 and 23),
  send_at     timestamptz not null,
  score       smallint not null,
  status      text not null default 'pending'
              check (status in ('pending', 'sending', 'sent', 'failed', 'expired')),
  created_at  timestamptz not null default now(),
  foreign key (user_id, endpoint) references public.push_subscriptions (user_id, endpoint) on delete cascade,
  -- 같은 기기·같은 발송 시각은 한 번만 예약한다
  unique (user_id, endpoint, send_at)
);

-- 발송 대기 중인 예약만 시각순으로 빠르게 찾는다
create index reminders_due_idx on public.reminders (send_at) where status = 'pending';

-- RLS: 본인 행만 다룬다. 발송 서버는 service role 키로 RLS를 건너뛴다.
alter table public.push_subscriptions enable row level security;
alter table public.reminders enable row level security;

create policy "본인 구독만 접근" on public.push_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "본인 예약 조회" on public.reminders
  for select using (user_id = auth.uid());

-- 예약은 발송 대기 상태로만 만들 수 있다 (status를 마음대로 바꾸는 것을 막는다)
create policy "본인 예약 생성" on public.reminders
  for insert with check (user_id = auth.uid() and status = 'pending');

create policy "본인 예약 취소" on public.reminders
  for delete using (user_id = auth.uid());
