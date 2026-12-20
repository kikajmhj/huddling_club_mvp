import { VerifyFailed, VerifyLogin } from "./verify-login";

// 메일의 링크가 맞으면 Supabase가 code를 붙여 여기로 보낸다.
// 만료되었거나 이미 쓴 링크면 code가 없다.
export default async function VerifyPage({
  searchParams,
}: PageProps<"/login/verify">) {
  const { code } = await searchParams;

  return (
    <main className="space-y-4">
      <h1 className="text-xl font-bold">로그인 확인</h1>
      {typeof code === "string" && code ? (
        <VerifyLogin code={code} />
      ) : (
        <VerifyFailed reason="expired" />
      )}
    </main>
  );
}
