-- S12. 링크를 지우고 되살린다
-- 하는 일: 링크를 휴지통에 넣은 때를 남기는 칸을 더한다.
-- YouTube의 7일 규칙(D20)을 지키도록 매일 작업의 함수 하나를 고치고 하나를 더한다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. 휴지통에 넣은 때. 비어 있으면 휴지통에 없는 링크다.
-- 30일이 지나면 완전히 지운다(D13). 완전히 지우는 일은 S14에서 만든다.
alter table public.links add column deleted_at timestamptz;

-- 2. app_server는 이 칸도 고칠 수 있다. 본인 줄만 고치게 하는 규칙은 S3의 links_update_own이 지킨다.
grant update (deleted_at) on public.links to app_server;

-- 3. 설정의 휴지통 목록을 빨리 찾는다. 휴지통에 있는 링크만 담는다.
create index links_trash on public.links (user_id, deleted_at)
  where deleted_at is not null;

-- 4. 휴지통에 있는 링크는 매일 작업이 다시 받지 않는다. 되살릴 때 다시 받는다.
-- 나머지는 YouTube 변경(20261224000000_youtube.sql)과 같다. 권한도 그대로 남는다.
create or replace function public.youtube_links_to_refresh(max_count integer)
returns table (link_id uuid, user_id uuid, video_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select id, user_id, youtube_video_id
  from public.links
  where youtube_fetched_at < now() - interval '25 days'
    and deleted_at is null
  order by youtube_fetched_at
  limit max_count;
$$;

-- 5. 휴지통에 들어간 지 4일이 지난 YouTube 링크는 YouTube에서 받은 제목과 설명을 지운다.
-- 매일 한 번 부르므로 늦어도 5일째에 지워져, 7일 규칙까지 이틀의 여유가 있다.
-- 제목은 주소로 되돌리고 '본문 못 읽음'으로 둔다. 되살리면 다시 받는다. 지운 개수를 돌려준다.
create function public.clear_trashed_youtube_data()
returns integer
language sql
security definer
set search_path = ''
as $$
  with cleared as (
    update public.links
    set title = url, body = null, status = 'failed'
    where youtube_video_id is not null
      and deleted_at < now() - interval '4 days'
      and (body is not null or title <> url)
    returning 1
  )
  select count(*)::integer from cleared;
$$;

revoke all on function public.clear_trashed_youtube_data() from public, anon, authenticated;
grant execute on function public.clear_trashed_youtube_data() to app_server;
