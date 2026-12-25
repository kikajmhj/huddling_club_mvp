import { logOut } from "@/app/settings/actions";
import { card, pageTitle, secondaryButton, subText } from "@/app/ui/classes";
import { requireReturningUser } from "@/lib/auth";
import { formatDate } from "@/lib/link-view";
import { RESTORE_DAYS } from "@/lib/users";
import { RestoreForm } from "./restore-form";

const DAY_MS = 24 * 60 * 60 * 1000;

// 탈퇴한 사람이 다시 로그인하면 자료를 보여 주기 전에 이 화면에서 먼저 묻는다(S13).
// 링크, 메모, 주제는 되살리기 전에는 하나도 보여 주지 않는다.
export default async function RestorePage() {
  const { user, withdrawnAt } = await requireReturningUser();
  const restoreUntil = new Date(withdrawnAt.getTime() + RESTORE_DAYS * DAY_MS);
  const canRestore = restoreUntil > new Date();

  return (
    <main className="space-y-6">
      <h1 className={pageTitle}>탈퇴한 계정이에요</h1>
      <div className={`${card} space-y-2`}>
        <p className="wrap-anywhere">
          {user.email} 계정은 {formatDate(withdrawnAt)}에 탈퇴했어요.
        </p>
        {canRestore ? (
          <p>
            {formatDate(restoreUntil)}까지 되살릴 수 있어요. 되살리면 링크, 메모,
            주제가 그대로 돌아와요.
          </p>
        ) : (
          <p>탈퇴한 지 30일이 지나 되살릴 수 없어요. 자료는 곧 완전히 지워져요.</p>
        )}
      </div>
      {canRestore ? (
        <>
          <RestoreForm />
          <p className={subText}>
            &apos;그대로 두기&apos;를 누르면 로그아웃돼요. 자료는{" "}
            {formatDate(restoreUntil)} 뒤에 완전히 지워져요.
          </p>
        </>
      ) : (
        <form action={logOut}>
          <button type="submit" className={`${secondaryButton} w-full`}>
            로그아웃
          </button>
        </form>
      )}
    </main>
  );
}
