-- S3. 링크를 붙여 넣어 담는다
-- 하는 일: 담은 링크(links)와 행동 기록(events) 표를 만들고, 본인 줄만 다루게 한다.
-- 새 코드를 배포하기 전에 실행한다. 이 표가 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. links 표
-- url은 사용자가 담은 주소, url_key는 광고 추적용 꼬리표를 뗀 비교용 주소다.
create table public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  url text not null check (url ~ '^https?://' and length(url) <= 2048),
  url_key text not null check (length(url_key) <= 2048),
  title text not null,
  source text not null check (source in ('paste', 'import')),
  first_saved_at timestamptz not null default now(),
  last_saved_at timestamptz not null default now(),
  -- 한 사람에게 같은 링크는 하나만 있다.
  unique (user_id, url_key),
  -- events가 남의 링크를 가리키지 못하게 하는 데 쓴다.
  unique (id, user_id)
);

-- 2. events 표
-- 검색어를 넣는 칸은 만들지 않는다. type은 행동이 생기는 슬라이스에서 하나씩 늘린다.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  type text not null check (type in ('save')),
  link_id uuid,
  source text check (source in ('paste', 'import')),
  created_at timestamptz not null default now(),
  foreign key (link_id, user_id) references public.links (id, user_id)
);

-- 3. 브라우저용 계정(anon, authenticated)은 막고, app_server에는 필요한 일만 허락한다.
-- 링크는 마지막으로 담은 때만 고칠 수 있다. 행동 기록은 추가만 할 수 있다.
revoke all on public.links, public.events from public, anon, authenticated;
grant select, insert (user_id, url, url_key, title, source), update (last_saved_at)
  on public.links to app_server;
grant insert (user_id, type, link_id, source) on public.events to app_server;

-- 4. 행 단위 권한(RLS): 서버가 알려 준 사용자 번호와 같은 줄만 다룬다.
alter table public.links enable row level security;
alter table public.events enable row level security;

create policy links_select_own on public.links
  for select to app_server
  using (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));

create policy links_insert_own on public.links
  for insert to app_server
  with check (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));

create policy links_update_own on public.links
  for update to app_server
  using (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid))
  with check (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));

create policy events_insert_own on public.events
  for insert to app_server
  with check (user_id = (select nullif(current_setting('app.user_id', true), '')::uuid));
