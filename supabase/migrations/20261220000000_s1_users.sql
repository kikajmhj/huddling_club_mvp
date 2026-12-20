-- S1. 이메일로 로그인한다
-- 하는 일: 앱 전용 계정(app_server)과 users 표를 만들고, 본인 줄만 다루게 한다.
-- 비밀번호는 이 파일에 적지 않는다. 이 파일을 실행한 뒤 따로 정한다.

-- 1. 앱 전용 계정
-- 비밀번호를 정하기 전에는 아무도 이 계정으로 들어올 수 없다.
create role app_server with login noinherit nocreatedb nocreaterole nobypassrls;
grant usage on schema public to app_server;

-- 2. 앞으로 만드는 표와 번호표도 브라우저용 계정에는 열어 주지 않는다.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

-- 3. users 표
-- id는 Supabase 로그인 계정의 번호다. 이메일은 복사하지 않는다.
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 4. 브라우저용 계정(anon, authenticated)은 막고, app_server에는 읽기와 추가만 준다.
revoke all on public.users from public, anon, authenticated;
grant select, insert (id) on public.users to app_server;

-- 5. 행 단위 권한(RLS): 서버가 알려 준 사용자 번호와 같은 줄만 다룬다.
-- 번호를 알려 주지 않으면 한 줄도 보이지 않고, 한 줄도 넣을 수 없다.
alter table public.users enable row level security;

create policy users_select_own on public.users
  for select to app_server
  using (id = (select nullif(current_setting('app.user_id', true), '')::uuid));

create policy users_insert_own on public.users
  for insert to app_server
  with check (id = (select nullif(current_setting('app.user_id', true), '')::uuid));
