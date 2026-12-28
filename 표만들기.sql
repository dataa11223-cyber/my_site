-- 설비 점검 기록을 담을 표를 만드는 글입니다.
-- 전체를 복사해 Supabase의 SQL Editor에 붙여 넣고 Run을 누르세요.

create table public.machine_check (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  check_date date not null,
  machine text not null check (char_length(machine) between 1 and 30),
  status text not null check (status in ('정상', '이상')),
  memo text not null default '' check (char_length(memo) <= 200)
);

-- 아래에서 허락한 일만 할 수 있게 잠급니다.
alter table public.machine_check enable row level security;

-- 누구나 읽기
create policy "누구나 읽기" on public.machine_check
  for select to anon, authenticated using (true);

-- 누구나 새로 쓰기 (고치기와 지우기는 안 됨)
create policy "누구나 새로 쓰기" on public.machine_check
  for insert to anon, authenticated with check (true);

grant select, insert on public.machine_check to anon, authenticated;
