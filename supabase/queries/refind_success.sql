-- S11. '다시 찾기 성공'을 센다 (읽기만 한다. 아무것도 바꾸지 않는다)
-- migrations 폴더의 파일과 달리 DB에 적용하는 파일이 아니다.
-- Supabase 대시보드 → SQL Editor에 붙여 넣고 Run을 누르면 숫자 한 줄이 나온다.
--
-- 기준(D14, PRD 5장):
--   다시 찾기 성공 = 저장한 다음 날 이후에 목록에서 그 링크를 눌러 연 사람
--   하루가 바뀌는 때 = 한국 시간 자정. '다음 날 이후'는 담은 날(한국 날짜)보다 연 날이 뒤인 것이다.
--   재는 기간 = 사람마다 가입한 때(users.created_at)부터 7일
--   비율의 분모 = 가입한 사람 전체
--   저장한 때 = 처음 담은 때(links.first_saved_at). 같은 링크를 다시 담아도 바뀌지 않는다.
--
-- 가입하고 7일이 아직 안 지난 사람도 분모에 들어간다. 그런 사람 수를 따로 보여 준다.

with successful as (
  select distinct e.user_id
  from public.events e
  join public.links l on l.id = e.link_id and l.user_id = e.user_id
  join public.users u on u.id = e.user_id
  where e.type = 'open'
    and e.created_at < u.created_at + interval '7 days'
    and (e.created_at at time zone 'Asia/Seoul')::date
      > (l.first_saved_at at time zone 'Asia/Seoul')::date
)
select
  (select count(*) from public.users) as "가입한 사람",
  (select count(*) from successful) as "다시 찾기 성공한 사람",
  round(
    100.0 * (select count(*) from successful)
      / nullif((select count(*) from public.users), 0),
    1
  ) as "비율(%)",
  (select count(*) from public.users
    where created_at > now() - interval '7 days') as "아직 7일이 안 지난 사람";
