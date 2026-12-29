-- Godaily DB Schema

-- 일기 테이블
create table diaries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text,
  content text not null default '',
  reflections jsonb not null default '[]',
  blocks jsonb,
  -- 'video': 영상 기록 (기존 양식), 'free': 자유 일기 (2026-07-10 추가)
  entry_type text not null default 'video' check (entry_type in ('video','free')),
  -- 자유 일기용 낮 시간 메모 (2026-07-10 추가): 틈틈이 기록 → 자기 전 content에 일기 정리
  memo text not null default '',
  mood text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- 인덱스
create index diaries_user_id_idx on diaries(user_id);
create index diaries_created_at_idx on diaries(created_at desc);
create index diaries_entry_type_idx on diaries(entry_type);

-- RLS 활성화
alter table diaries enable row level security;

-- RLS 정책: 로그인 미구현 단일 사용자 앱 — 익명/인증 모두 전체 접근 허용
-- (주의: anon key로 누구나 읽기/쓰기 가능. 비공개 보장 안 됨)
create policy "Public full access"
  on diaries for all to anon, authenticated
  using (true) with check (true);

-- updated_at 자동 갱신 트리거 (search_path 고정)
create or replace function update_updated_at()
returns trigger
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger diaries_updated_at
  before update on diaries
  for each row
  execute function update_updated_at();

-- 로그인 시도 기록: 비밀번호 마구 넣기 제한용 (2026-12-09)
create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);
alter table login_attempts enable row level security;
grant select, insert on login_attempts to anon;
create policy "Add attempts" on login_attempts for insert to anon with check (true);
create policy "Read attempts" on login_attempts for select to anon using (true);

-- 계획 (2026-12-29): 일기와 따로 둔다.
-- 서버가 보내는 열쇠(x-godaily-key)가 맞을 때만 열린다. anon key만으로는 못 읽고 못 쓴다.
-- <열쇠의 sha256> 자리에는 실행할 때 값을 넣고, 저장소에는 적지 않는다.
create table if not exists plans (
  id uuid default gen_random_uuid() primary key,
  text text not null,
  slot text not null default 'today' check (slot in ('today','week','later')),
  due date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
alter table plans enable row level security;
grant select, insert, update, delete on plans to anon;
create policy "Server key only" on plans for all to anon
  using (encode(sha256(convert_to(coalesce(current_setting('request.headers', true)::json ->> 'x-godaily-key', ''), 'UTF8')), 'hex') = '<열쇠의 sha256>')
  with check (encode(sha256(convert_to(coalesce(current_setting('request.headers', true)::json ->> 'x-godaily-key', ''), 'UTF8')), 'hex') = '<열쇠의 sha256>');
