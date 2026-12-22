import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brain-mark";
import { getOpenRound } from "@/db/rounds";
import { canSignIn, COLLEGE } from "@/lib/auth";
import { getUser, isAdmin, safePath } from "@/lib/session";
import { signIn, signOut } from "./actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

/** Google's own mark, in its own colours, as its guidelines ask. */
const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.600l6.85-6.850C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.220l7.98 6.190C12.43 13.72 17.74 9.5 24 9.500z" />
    <path fill="#4285F4" d="M46.98 24.550c0-1.57-.15-3.09-.38-4.550H24v9.020h12.940c-.58 2.96-2.26 5.48-4.78 7.180l7.73 6c4.51-4.18 7.09-10.36 7.09-17.650z" />
    <path fill="#FBBC05" d="M10.53 28.590c-.48-1.45-.76-2.99-.76-4.590s.27-3.14.76-4.590l-7.98-6.190C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.780l7.97-6.190z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.810l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.910l-7.98 6.190C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export default async function Login({ searchParams }: { searchParams: Promise<{ to?: string; error?: string }> }) {
  const { to: wanted, error } = await searchParams;
  const to = safePath(wanted);
  const user = await getUser();
  if (user && to !== "/login") redirect(to);
  const round = user && (await getOpenRound());
  return (
    <section className="grid-lines grid min-h-[calc(100svh-4.5rem)] place-items-center bg-blue px-5 py-14">
      <div className="w-full max-w-md rounded-xl bg-paper p-7 sm:p-10">
        <Logo />
        {user ? (
          <>
            <h1 className="mt-8 text-heading">Hello, {user.name.split(" ")[0]}</h1>
            <p className="mt-2 text-muted">You are signed in as {user.email}.</p>
            <div className="mt-7 grid gap-3">
              {round ? <Link href={`/induction/${round.slug}`} className="button">Open {round.title}</Link> : <p>No induction round is open right now.</p>}
              {isAdmin(user) && <Link href="/admin" className="button">Admin dashboard</Link>}
              <form action={signOut}>
                <button type="submit" className="link min-h-11 font-medium">Sign out</button>
              </form>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-8 text-heading">Sign in or sign up</h1>
            <p className="mt-2 text-muted">Use the Google account IIT Indore gave you. Your account here is made the first time you sign in.</p>
            {error && (
              <p role="alert" className="mt-5 border-l-4 border-ink bg-panel px-4 py-3">
                {error === "access_denied" ? "Sign-in was cancelled." : `That did not work. Only accounts ending in @${COLLEGE} can sign in.`}
              </p>
            )}
            <form action={signIn} className="mt-7">
              <input type="hidden" name="to" value={to} />
              <button type="submit" disabled={!canSignIn} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-full border border-ink/30 font-medium transition-colors hover:bg-panel disabled:cursor-not-allowed disabled:opacity-50">
                <GoogleMark />
                Continue with Google
              </button>
            </form>
            <p className="mt-4 text-sm text-muted">{canSignIn ? `Only @${COLLEGE} accounts are accepted.` : "Sign-in opens soon."}</p>
          </>
        )}
      </div>
    </section>
  );
}
