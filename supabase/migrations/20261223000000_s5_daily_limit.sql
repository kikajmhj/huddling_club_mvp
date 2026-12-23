-- S5. 이미 담은 링크와 남은 개수를 보고 고른다
-- 하는 일: 서버가 오늘 담은 개수를 셀 수 있게, 본인의 행동 기록(events)을 읽게 한다. 새 칸은 만들지 않는다.
-- 새 코드를 배포하기 전에 실행한다. 실행하지 않으면 오늘 담은 개수를 세지 못해 링크를 담을 때마다 저장 실패로 보인다.

-- 1. app_server는 행동 기록의 사용자, 종류, 때만 읽을 수 있다. 어느 링크인지와 담은 방법은 읽지 않는다.
grant select (user_id, type, created_at) on public.events to app_server;

-- 2. 행 단위 권한(RLS): 서버가 알려 준 사용자 번호와 같은 줄만 읽는다.
create policy events_select_own on public.events
  for select to app_server
  using (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));

-- 3. 오늘(한국 시간) 새로 담은 개수를 빨리 센다. '저장' 기록만 담는다.
create index events_user_save_time on public.events (user_id, created_at)
  where type = 'save';
