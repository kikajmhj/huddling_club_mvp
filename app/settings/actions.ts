"use server";

import { redirect } from "next/navigation";
import { createSupabaseClient, signOutThisBrowser } from "@/lib/supabase";

export async function logOut(): Promise<void> {
  await signOutThisBrowser(await createSupabaseClient());
  redirect("/login");
}
