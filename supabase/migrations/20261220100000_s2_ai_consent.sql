-- S2. AI에 보내는 내용을 읽고 동의한다
-- 하는 일: users 표에 '동의한 때' 칸을 더하고, 본인 줄의 그 칸만 고칠 수 있게 한다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. 동의한 때. 비어 있으면 아직 동의하지 않은 것이다.
alter table public.users add column ai_consent_at timestamptz;

-- 2. app_server는 이 칸만 고칠 수 있다. 번호와 가입한 때는 여전히 고칠 수 없다.
grant update (ai_consent_at) on public.users to app_server;

-- 3. 행 단위 권한(RLS): 본인 줄만 고친다.
create policy users_update_own on public.users
  for update to app_server
  using (id = (select nullif(current_setting('app.user_id', true), '')::uuid))
  with check (id = (select nullif(current_setting('app.user_id', true), '')::uuid));
