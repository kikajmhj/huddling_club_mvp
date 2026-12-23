"use client";

import { useFormStatus } from "react-dom";
import { secondaryButton } from "@/app/ui/classes";

// Discord로 이동하는 동안에는 다시 누를 수 없게 한다.
export function DiscordButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`${secondaryButton} w-full`}
    >
      {pending ? "이동하는 중" : "Discord로 계속하기"}
    </button>
  );
}
