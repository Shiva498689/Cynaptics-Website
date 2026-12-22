"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, canSignIn } from "@/lib/auth";
import { safePath } from "@/lib/session";

export async function signIn(form: FormData) {
  const to = safePath(form.get("to"));
  if (!canSignIn) redirect("/login");
  const { url } = await auth.api.signInSocial({ headers: await headers(), body: { provider: "google", callbackURL: to, errorCallbackURL: `/login?to=${encodeURIComponent(to)}` } });
  redirect(url!);
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
