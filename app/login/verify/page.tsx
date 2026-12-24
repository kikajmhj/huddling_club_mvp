import { pageTitle } from "@/app/ui/classes";
import {
  ConfirmEmailLogin,
  type FailureReason,
  VerifyFailed,
  VerifyLogin,
} from "./verify-login";

// 여기로 오는 길은 둘이다.
// - 메일의 링크: Supabase 메일 양식이 token_hash와 type=email을 붙인다. '로그인하기'를 눌러야 로그인한다.
// - Google에서 허용(그리고 양식을 바꾸기 전에 보낸 메일의 링크): Supabase가 code를 붙인다. 저절로 로그인한다.
export default async function VerifyPage({
  searchParams,
}: PageProps<"/login/verify">) {
  const {
    token_hash: tokenHash,
    type,
    code,
    error,
    error_code: errorCode,
  } = await searchParams;

  return (
    <main className="space-y-6">
      <h1 className={pageTitle}>로그인 확인</h1>
      {typeof tokenHash === "string" && tokenHash && type === "email" ? (
        <ConfirmEmailLogin tokenHash={tokenHash} />
      ) : typeof code === "string" && code ? (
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
  // Google 화면에서 취소하면 Supabase가 오류 번호 없이 access_denied만 붙인다.
  if (error === "access_denied" && !errorCode) return "google_cancelled";
  return "google_failed";
}
