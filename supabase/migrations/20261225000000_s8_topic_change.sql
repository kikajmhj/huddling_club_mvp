-- S8. 잘못 붙은 주제를 바꾼다
-- 하는 일: 행동 기록(events)에 '주제 수정'(topic_change)을 남길 수 있게 한다(D14).
-- 새 코드를 배포하기 전에 실행한다. 이것이 없으면 주제를 바꿀 때 기록을 넣지 못해 저장이 실패한다.
-- 주제를 바꾸는 데 필요한 권한(links의 topic_id·topic_set_by 바꾸기, topics 읽기와 추가)은 S7에서 이미 주었다.

-- 1. 기록 종류에 topic_change를 더한다.
alter table public.events drop constraint events_type_check;
alter table public.events
  add constraint events_type_check
  check (type in ('save', 'search_start', 'open', 'topic_change'));

-- 2. '주제 수정'은 어느 링크의 주제를 바꿨는지 남기고, 담은 방법(source)은 비운다.
-- events의 (link_id, user_id)는 links의 (id, user_id)를 가리키므로, 남의 링크에 대한 기록은 들어가지 않는다.
-- 어느 주제에서 어느 주제로 바꿨는지는 남기지 않는다. 수정률(D14)은 바꾼 링크 수만 센다.
alter table public.events
  add constraint events_topic_change_has_link
  check (type <> 'topic_change' or (link_id is not null and source is null));
