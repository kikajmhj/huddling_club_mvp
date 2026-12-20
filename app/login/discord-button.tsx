"use client";

import { useFormStatus } from "react-dom";

// Discord로 이동하는 동안에는 다시 누를 수 없게 한다.
export function DiscordButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="border border-gray-900 px-4 py-2 disabled:opacity-50"
    >
      {pending ? "이동하는 중" : "Discord로 계속하기"}
    </button>
  );
}
