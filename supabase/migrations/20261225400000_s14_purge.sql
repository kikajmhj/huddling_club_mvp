-- S14. 지운 자료를 완전히 없앤다
-- 하는 일:
--   1. 링크를 완전히 지우면 그 링크의 행동 기록(저장·열기·주제 수정)도 함께 지워지게 한다.
--   2. app_server가 휴지통에 있는 본인 링크만 완전히 지울 수 있게 한다.
--   3. 탈퇴한 사람 수를 남기는 표(withdrawals)와, 계정이 지워질 때 하나 늘리는 트리거를 만든다.
--   4. 매일 작업의 함수 두 개를 만든다. 30일이 지난 휴지통 링크 지우기, 탈퇴한 지 30일이 지난 사람의 자료 지우기.
-- 새 코드를 배포하기 전에 실행한다. 실행하지 않으면 휴지통의 '완전히 지우기'와 매일 작업이 실패한다.

-- 1. 링크를 지우면 그 링크를 가리키는 행동 기록도 지운다(2026-12-25 메이커 결정).
-- 기록에는 언제 무엇을 했는지만 있고 제목·본문·메모는 없지만, 완전히 지운 링크의 흔적을 남기지 않는다.
-- 그래서 그 링크의 '저장' 기록이 빠져 오늘 담은 개수(S5)가 줄고, 지표 '다시 찾기 성공'에서도 빠진다.
alter table public.events
  drop constraint events_link_id_user_id_fkey,
  add constraint events_link_id_user_id_fkey foreign key (link_id, user_id)
    references public.links (id, user_id) on delete cascade;

-- 2. app_server는 휴지통에 있는 본인 링크만 지울 수 있다.
-- 휴지통에 없는 링크는 지우지 못한다. 목록에서 지우면 먼저 휴지통으로 간다(S12).
grant delete on public.links to app_server;

create policy links_delete_own_trashed on public.links
  for delete to app_server
  using (
    user_id = (select nullif(current_setting('app.user_id', true), '')::uuid)
    and deleted_at is not null
  );

-- 3. 탈퇴한 사람 수. 누구인지 알 수 있는 내용은 남기지 않고, 탈퇴한 날(한국 날짜)만 남긴다.
-- app_server에는 아무 권한도 주지 않는다. 늘리는 일은 아래 트리거만 한다.
-- 세어 볼 때는 SQL Editor에서 select count(*) from public.withdrawals; 를 실행한다.
create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  withdrawn_on date not null
);

revoke all on public.withdrawals from public, anon, authenticated;
alter table public.withdrawals enable row level security;

-- 탈퇴한 사람의 users 줄이 지워지면 하나 늘린다.
-- users 줄은 Supabase 로그인 계정을 지울 때 함께 지워진다(users_id_fkey의 on delete cascade).
-- 그때 지우는 쪽은 Supabase 로그인 서버라 이 표에 쓸 권한이 없으므로, 함수 주인의 권한으로 넣는다.
create function public.count_withdrawal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.withdrawals (withdrawn_on)
  values ((old.deleted_at at time zone 'Asia/Seoul')::date);
  return null;
end;
$$;

revoke all on function public.count_withdrawal() from public, anon, authenticated;

create trigger users_count_withdrawal
  after delete on public.users
  for each row
  when (old.deleted_at is not null)
  execute function public.count_withdrawal();

-- 4. 휴지통에 들어간 지 30일이 지난 링크를 완전히 지운다(D13). 그 링크의 행동 기록도 함께 지워진다(1번).
-- 매일 한 번 부른다. 한 번에 max_count개까지 지우고, 남은 것은 다음 날 지운다. 지운 개수를 돌려준다.
create function public.purge_trashed_links(max_count integer)
returns integer
language sql
security definer
set search_path = ''
as $$
  with purged as (
    delete from public.links
    where id in (
      select id from public.links
      where deleted_at < now() - interval '30 days'
      order by deleted_at
      limit max_count
    )
    returning 1
  )
  select count(*)::integer from purged;
$$;

revoke all on function public.purge_trashed_links(integer) from public, anon, authenticated;
grant execute on function public.purge_trashed_links(integer) to app_server;

-- 5. 탈퇴한 지 30일이 지난 사람의 링크, 행동 기록, 주제를 모두 지우고 그 사람의 번호를 돌려준다(D13).
-- 매일 작업은 돌려받은 번호로 Supabase 로그인 계정(이메일)을 지운다. 그러면 users 줄도 지워지고 3번의 트리거가 수를 센다.
-- users 줄은 여기서 지우지 않는다. 로그인 계정을 지우지 못하면 다음 날 이 함수가 그 사람을 다시 돌려줘, 다시 지울 수 있다.
-- 한 번에 max_count명까지 다룬다. 주소, 제목, 이메일은 돌려주지 않는다.
create function public.purge_withdrawn_users(max_count integer)
returns setof uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  due uuid[];
begin
  select array_agg(u.id) into due
  from (
    select id from public.users
    where deleted_at < now() - interval '30 days'
    order by deleted_at
    limit max_count
  ) u;
  if due is null then
    return;
  end if;
  -- 링크를 먼저 지운다. 링크의 행동 기록은 함께 지워지고(1번), 링크가 가리키던 주제를 지울 수 있게 된다.
  delete from public.links l where l.user_id = any (due);
  -- 링크가 없는 기록(찾기 시작)
  delete from public.events e where e.user_id = any (due);
  delete from public.topics t where t.user_id = any (due);
  return query select unnest(due);
end;
$$;

revoke all on function public.purge_withdrawn_users(integer) from public, anon, authenticated;
grant execute on function public.purge_withdrawn_users(integer) to app_server;
