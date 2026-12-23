import { pageTitle } from "@/app/ui/classes";
import { type FailureReason, VerifyFailed, VerifyLogin } from "./verify-login";

// 메일의 링크가 맞거나 Discord에서 허용하면 Supabase가 code를 붙여 여기로 보낸다.
export default async function VerifyPage({
  searchParams,
}: PageProps<"/login/verify">) {
  const { code, error, error_code: errorCode } = await searchParams;

  return (
    <main className="space-y-6">
      <h1 className={pageTitle}>로그인 확인</h1>
      {typeof code === "string" && code ? (
        <VerifyLogin code={code} />
      ) : (
        <VerifyFailed reason={readFailureReason(error, errorCode)} />
      )}
    </main>
  );
}

type QueryValue = string | string[] | undefined;

// code가 없으면 로그인하지 못한 것이다. Supabase가 주소에 붙인 값으로 까닭을 나눈다.
function readFailureReason(
  error: QueryValue,
  errorCode: QueryValue,
): FailureReason {
  // 메일의 링크가 만료되었거나 이미 쓴 링크면 otp_expired가 온다.
  if (!error || errorCode === "otp_expired") return "expired";
  // Discord 화면에서 취소하면 오류 번호 없이 access_denied만 온다.
  if (error === "access_denied" && !errorCode) return "discord_cancelled";
  return "discord_failed";
}
