// 브라우저의 '프로필 경로'(chrome://version, edge://version)로 그 프로필의 방문 기록 파일 위치를 만든다(D1-1).
// 프로필이 여러 개면 두 번째부터 'Profile 1', 'Profile 2' 폴더를 쓰고, 방문 기록은 그 폴더의 History 파일이다.
// 붙여 넣은 글자에 이름표('프로필 경로')나 따옴표, 끝의 구분자가 섞여 와도 경로만 쓴다.
// 경로가 아니면(구분자 \ 나 / 가 없으면) null. 이 값은 화면 안에서만 쓰고 서버로 보내지 않는다.
export function historyPathFrom(pasted: string): string | null {
  const line = pasted
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find((part) => /[\\/]/.test(part));
  if (!line) return null;

  // 이름표가 앞에 붙어 왔으면 드라이브 문자(C:\), ~/, / 중 먼저 나오는 곳부터 쓴다.
  const start = line.search(/[A-Za-z]:[\\/]|~[\\/]|\//);
  const folder = (start > 0 ? line.slice(start) : line)
    .replace(/^["'\s]+|["'\s]+$/g, "")
    .replace(/[\\/]+$/, "");
  if (!/[\\/]/.test(folder)) return null;

  // 파일 위치까지 붙여 넣었으면 그대로 쓴다.
  if (/[\\/]History$/i.test(folder)) return folder;
  const separator = folder.includes("\\") ? "\\" : "/";
  return `${folder}${separator}History`;
}
