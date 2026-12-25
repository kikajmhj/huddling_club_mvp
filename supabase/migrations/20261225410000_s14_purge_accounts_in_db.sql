-- S14 고침. 탈퇴한 지 30일이 지난 사람의 로그인 계정(이메일)도 DB 함수가 지운다(2026-12-25 메이커 결정).
-- 처음(20261225400000_s14_purge.sql)에는 이 함수가 자료만 지우고, 매일 작업이 Supabase 비밀 키로 로그인 계정을 지웠다.
-- 비밀 키는 RLS를 무시하고 모든 자료와 계정을 다룰 수 있어, 새어 나가면 모든 이메일을 보고 아무 계정으로나 로그인할 수 있다.
-- 이 함수는 탈퇴한 지 30일이 지난 계정만 지울 수 있으므로, 비밀 키를 두지 않는다.
-- 20261225400000_s14_purge.sql 다음에, 새 코드를 배포하기 전에 실행한다.
-- 실행하지 않으면 매일 작업이 실패한다(이 함수가 돌려주는 모양이 바뀌었다).

-- 돌려주는 모양이 바뀌어(사람 번호 목록 → 지운 계정 수) create or replace로는 바꿀 수 없어 지우고 다시 만든다.
drop function public.purge_withdrawn_users(integer);

-- 탈퇴한 지 30일이 지난 사람의 링크, 행동 기록, 주제, 로그인 계정을 모두 지우고 지운 계정 수를 돌려준다(D13).
-- 로그인 계정(auth.users)을 지우면 Supabase가 연결해 둔 로그인 수단·세션 기록과 users 줄이 함께 지워진다.
-- users 줄이 지워질 때 트리거(count_withdrawal)가 탈퇴한 사람 수를 하나 늘린다(날짜만 남김).
-- 모두 한 번에 지우므로, 중간에 실패하면 아무것도 지워지지 않고 다음 날 다시 지운다.
-- 한 번에 max_count명까지 다룬다. 사람 번호, 주소, 제목, 이메일은 돌려주지 않는다.
-- 함수 주인(postgres)이 auth.users를 지울 권한이 있어야 한다(2026-12-25 배포된 DB에서 확인).
create function public.purge_withdrawn_users(max_count integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  due uuid[];
  deleted integer;
begin
  select array_agg(u.id) into due
  from (
    select id from public.users
    where deleted_at < now() - interval '30 days'
    order by deleted_at
    limit max_count
  ) u;
  if due is null then
    return 0;
  end if;
  -- 링크를 먼저 지운다. 링크의 행동 기록은 함께 지워지고, 링크가 가리키던 주제를 지울 수 있게 된다.
  delete from public.links l where l.user_id = any (due);
  -- 링크가 없는 기록(찾기 시작)
  delete from public.events e where e.user_id = any (due);
  delete from public.topics t where t.user_id = any (due);
  -- 이메일이 있는 로그인 계정. users 줄도 함께 지워진다.
  delete from auth.users a where a.id = any (due);
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke all on function public.purge_withdrawn_users(integer) from public, anon, authenticated;
grant execute on function public.purge_withdrawn_users(integer) to app_server;
