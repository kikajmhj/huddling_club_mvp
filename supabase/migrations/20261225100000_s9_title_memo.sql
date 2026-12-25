-- S9. 제목과 메모를 고친다
-- 하는 일: 링크에 한 줄 메모(memo)와 사용자가 제목을 고쳤는지(title_edited)를 더하고,
-- 서버가 둘을 고칠 수 있게 한다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. 메모: 비어 있으면 null이다. 앞뒤 빈칸 없이 200자까지 [가정].
-- 서버가 줄바꿈과 여러 칸의 빈칸을 한 칸으로 바꿔 저장한다.
alter table public.links
  add column memo text
    check (memo is null or (memo = btrim(memo) and length(memo) between 1 and 200)),
  -- 사용자가 제목을 고쳤으면 true. 본문을 읽은 결과(S6)가 고친 제목을 덮어쓰지 않는다.
  add column title_edited boolean not null default false;

-- 2. 서버는 메모와 고침 표시를 바꿀 수 있다. 제목을 바꾸는 권한은 S6에서 이미 주었다.
-- 읽기는 S3에서 표 전체에 주었으므로 새 칸도 읽을 수 있다.
-- 새 칸도 S3의 links_update_own이 지켜, 본인 링크만 고친다.
grant update (memo, title_edited) on public.links to app_server;
