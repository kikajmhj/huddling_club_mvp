-- S7. 주제별로 나뉜 목록을 본다
-- 하는 일: 주제(topics) 표를 만들고, 링크에 주제를 붙이는 칸을 더하고, 본인 것만 다루게 한다.
-- 새 코드를 배포하기 전에 실행한다. 이 표가 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. topics 표
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null check (name = btrim(name) and length(name) between 1 and 30),
  -- 한 사람에게 같은 이름의 주제는 하나만 있다.
  unique (user_id, name),
  -- links가 남의 주제를 가리키지 못하게 하는 데 쓴다.
  unique (id, user_id)
);

-- 2. 링크에 붙은 주제
-- topic_id는 지금 주제, ai_topic_id는 AI가 처음 정한 주제, topic_set_by는 누가 정했는지다.
-- topic_set_by가 비어 있으면 아직 나누는 중이다. 'ai'인데 topic_id가 비어 있으면 '미분류'다.
alter table public.links
  add column topic_id uuid,
  add column ai_topic_id uuid,
  add column topic_set_by text check (topic_set_by in ('ai', 'user')),
  add constraint links_topic_needs_setter check (topic_id is null or topic_set_by is not null),
  add constraint links_topic_own foreign key (topic_id, user_id)
    references public.topics (id, user_id),
  add constraint links_ai_topic_own foreign key (ai_topic_id, user_id)
    references public.topics (id, user_id);

-- 3. 브라우저용 계정(anon, authenticated)은 막고, app_server에는 필요한 일만 허락한다.
-- 주제는 읽고 추가만 한다. 이름 바꾸기와 지우기는 만들지 않으므로 허락하지 않는다.
revoke all on public.topics from public, anon, authenticated;
grant select, insert (user_id, name) on public.topics to app_server;
grant update (topic_id, ai_topic_id, topic_set_by) on public.links to app_server;

-- 4. 행 단위 권한(RLS): 서버가 알려 준 사용자 번호와 같은 줄만 다룬다.
-- links의 새 칸은 S3의 links_update_own이 그대로 지킨다.
alter table public.topics enable row level security;

create policy topics_select_own on public.topics
  for select to app_server
  using (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));

create policy topics_insert_own on public.topics
  for insert to app_server
  with check (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));
