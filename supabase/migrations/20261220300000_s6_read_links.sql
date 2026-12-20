-- S6. 담은 링크의 본문이 읽혔는지 확인한다
-- 하는 일: links 표에 '처리 상태'와 '본문 글자' 칸을 더하고, 본인 줄의 그 칸과 제목만 고칠 수 있게 한다.
-- 새 코드를 배포하기 전에 실행한다. 이 칸이 없으면 '내 자료' 화면이 열리지 않는다.

-- 1. 처리 상태와 본문 글자
-- 담으면 '처리 중'(processing)으로 시작해 '완료'(done)나 '실패'(failed)가 된다.
-- 본문은 '완료'일 때만 있다.
alter table public.links
  add column status text not null default 'processing'
    check (status in ('processing', 'done', 'failed')),
  add column body text check (length(body) <= 50000),
  add constraint links_body_only_when_done check ((status = 'done') = (body is not null));

-- 2. app_server는 새 칸과 제목도 고칠 수 있다. 주소와 처음 저장한 때는 여전히 고칠 수 없다.
-- 본인 줄만 고치게 하는 행 단위 권한(RLS)은 S3의 links_update_own이 그대로 지킨다.
grant update (status, body, title) on public.links to app_server;
