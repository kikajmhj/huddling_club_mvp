-- S13. 탈퇴하고 돌아온다
-- 하는 일: 탈퇴한 때를 남기는 칸을 더한다.
-- YouTube의 7일 규칙(D20)을 지키도록 매일 작업의 함수 하나를 고치고 하나를 더한다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 로그인한 화면이 하나도 열리지 않는다.

-- 1. 탈퇴한 때. 비어 있으면 탈퇴하지 않은 사람이다.
-- 30일 안에 다시 로그인하면 되살릴 수 있고, 30일이 지나면 완전히 지운다(D13). 완전히 지우는 일은 S14에서 만든다.
alter table public.users add column deleted_at timestamptz;

-- 2. app_server는 이 칸도 고칠 수 있다. 본인 줄만 고치게 하는 규칙은 S2의 users_update_own이 지킨다.
grant update (deleted_at) on public.users to app_server;

-- 3. 탈퇴한 사람의 링크와 휴지통에 있는 링크는 매일 작업이 다시 받지 않는다. 되살릴 때 다시 받는다.
-- 나머지는 S12 변경(20261225200000_s12_trash.sql)과 같다. 권한도 그대로 남는다.
create or replace function public.youtube_links_to_refresh(max_count integer)
returns table (link_id uuid, user_id uuid, video_id text)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, l.user_id, l.youtube_video_id
  from public.links l
  join public.users u on u.id = l.user_id
  where l.youtube_fetched_at < now() - interval '25 days'
    and l.deleted_at is null
    and u.deleted_at is null
  order by l.youtube_fetched_at
  limit max_count;
$$;

-- 4. 탈퇴한 지 4일이 지난 사람의 YouTube 링크는 YouTube에서 받은 제목과 설명을 지운다.
-- 휴지통(S12)과 같은 규칙이다. 매일 한 번 부르므로 늦어도 5일째에 지워져, 7일 규칙까지 이틀의 여유가 있다.
-- 제목은 주소로 되돌리고 '본문 못 읽음'으로 둔다. 되살리면 다시 받는다. 지운 개수를 돌려준다.
create function public.clear_withdrawn_youtube_data()
returns integer
language sql
security definer
set search_path = ''
as $$
  with cleared as (
    update public.links l
    set title = l.url, body = null, status = 'failed'
    from public.users u
    where u.id = l.user_id
      and u.deleted_at < now() - interval '4 days'
      and l.youtube_video_id is not null
      and (l.body is not null or l.title <> l.url)
    returning 1
  )
  select count(*)::integer from cleared;
$$;

revoke all on function public.clear_withdrawn_youtube_data() from public, anon, authenticated;
grant execute on function public.clear_withdrawn_youtube_data() to app_server;
