-- YouTube 링크 (D20)
-- 하는 일: YouTube API로 받은 영상 번호와 받은 때를 남기는 칸을 더하고,
-- 매일 작업이 YouTube의 30일 규칙을 지키는 데 쓰는 함수 두 개를 만든다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 YouTube 링크를 담을 때 읽기가 실패한다.

-- 1. YouTube API로 제목과 설명을 받은 링크만 두 칸이 채워진다.
alter table public.links
  add column youtube_video_id text check (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  add column youtube_fetched_at timestamptz,
  add constraint links_youtube_together
    check ((youtube_video_id is null) = (youtube_fetched_at is null));

-- 2. app_server는 새 칸도 고칠 수 있다. 본인 줄만 고치게 하는 규칙은 S3의 links_update_own이 지킨다.
grant update (youtube_video_id, youtube_fetched_at) on public.links to app_server;

-- 3. 오래된 것부터 빨리 찾는다. YouTube 링크만 담는다.
create index links_youtube_fetched_at on public.links (youtube_fetched_at)
  where youtube_fetched_at is not null;

-- 4. 매일 작업은 누구의 요청도 아니라서 행 단위 권한으로는 줄이 하나도 보이지 않는다.
-- 그래서 꼭 필요한 일만 하는 함수 두 개를 만들어, 이 함수로만 모든 사람의 YouTube 링크를 다룬다.

-- 4-1. 다시 받을 링크: 받은 지 25일이 넘은 것. 30일이 되기 전에 여유를 두고 받는다.
-- 링크 번호, 사용자 번호, 영상 번호만 돌려준다. 주소, 제목, 본문은 돌려주지 않는다.
create function public.youtube_links_to_refresh(max_count integer)
returns table (link_id uuid, user_id uuid, video_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select id, user_id, youtube_video_id
  from public.links
  where youtube_fetched_at < now() - interval '25 days'
  order by youtube_fetched_at
  limit max_count;
$$;

-- 4-2. 30일이 넘도록 다시 받지 못한 링크는 YouTube에서 받은 제목과 설명을 지운다.
-- 제목은 주소로 되돌리고 '본문 못 읽음'으로 둔다. 다음에 다시 받으면 되살아난다. 지운 개수를 돌려준다.
create function public.expire_youtube_data()
returns integer
language sql
security definer
set search_path = ''
as $$
  with cleared as (
    update public.links
    set title = url, body = null, status = 'failed'
    where youtube_fetched_at < now() - interval '30 days'
      and (body is not null or title <> url)
    returning 1
  )
  select count(*)::integer from cleared;
$$;

revoke all on function public.youtube_links_to_refresh(integer), public.expire_youtube_data()
  from public, anon, authenticated;
grant execute on function public.youtube_links_to_refresh(integer), public.expire_youtube_data()
  to app_server;

-- 5. 이 변경 전에 담은 YouTube 링크도 다음 매일 작업에서 API로 다시 받는다.
-- 주소에서 영상 번호를 꺼내고(lib/youtube.ts의 youtubeVideoId와 같은 규칙), 받은 때를 26일 전으로 둔다.
-- 그러면 다시 받을 대상이 되고, 그날 받지 못해도 30일 규칙으로 지워지기까지 4일의 여유가 있다.
update public.links
set youtube_video_id = (regexp_match(url, '^https?://(?:(?:www|m|music)\.)?(?:youtube\.com/(?:watch\?(?:[^#]*&)?v=|(?:shorts|live|embed|v)/)|youtu\.be/|youtube-nocookie\.com/embed/)([A-Za-z0-9_-]{11})(?:[^A-Za-z0-9_-]|$)', 'i'))[1],
  youtube_fetched_at = now() - interval '26 days'
where youtube_video_id is null
  and url ~* '^https?://(?:(?:www|m|music)\.)?(?:youtube\.com/(?:watch\?(?:[^#]*&)?v=|(?:shorts|live|embed|v)/)|youtu\.be/|youtube-nocookie\.com/embed/)([A-Za-z0-9_-]{11})(?:[^A-Za-z0-9_-]|$)';
