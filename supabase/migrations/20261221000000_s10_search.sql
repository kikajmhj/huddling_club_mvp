-- S10. 기억나는 단어와 주제로 좁힌다
-- 하는 일: 행동 기록(events)에 '찾기 시작'(search_start)을 남길 수 있게 한다.
-- 새 칸은 만들지 않는다. 검색어와 누른 주제는 남기지 않는다(D14).
-- 새 코드를 배포하기 전에 실행한다. 실행하지 않으면 찾기는 되지만 '찾기 시작'이 기록되지 않는다.

-- 1. 행동 종류에 '찾기 시작'을 더한다.
alter table public.events drop constraint events_type_check;
alter table public.events
  add constraint events_type_check check (type in ('save', 'search_start'));

-- 2. '찾기 시작'은 어느 링크의 일도 아니므로 링크와 담은 방법을 비워 둔다.
alter table public.events
  add constraint events_search_start_has_no_link
  check (type <> 'search_start' or (link_id is null and source is null));

-- 권한(grant)과 행 단위 권한(RLS)은 S3 그대로다.
-- app_server는 행동 기록을 추가만 할 수 있고, 본인 번호로만 추가할 수 있다.
