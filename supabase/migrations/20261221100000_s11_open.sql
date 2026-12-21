-- S11. 찾던 자료를 연다
-- 하는 일: 행동 기록(events)에 '열기'(open)를 남길 수 있게 한다.
-- 누가(user_id), 언제(created_at), 어느 링크(link_id)를 열었는지만 남긴다. 새 칸은 만들지 않는다(D14).
-- 새 코드를 배포하기 전에 실행한다. 실행하지 않으면 링크는 열리지만 '열기'가 기록되지 않는다.

-- 1. 행동 종류에 '열기'를 더한다.
alter table public.events drop constraint events_type_check;
alter table public.events
  add constraint events_type_check
  check (type in ('save', 'search_start', 'open'));

-- 2. '열기'는 반드시 어느 링크를 연 것이다. 담은 방법은 담을 때만 쓰므로 비워 둔다.
alter table public.events
  add constraint events_open_has_link
  check (type <> 'open' or (link_id is not null and source is null));

-- 권한(grant)과 행 단위 권한(RLS)은 S3 그대로다.
-- app_server는 행동 기록을 추가만 할 수 있고, 본인 번호로만 추가할 수 있다.
-- events의 (link_id, user_id)는 links의 (id, user_id)를 가리키므로, 남의 링크를 연 기록은 들어가지 않는다.
-- 기록을 보는 화면은 없다. '다시 찾기 성공'은 supabase/queries/refind_success.sql로 센다.
