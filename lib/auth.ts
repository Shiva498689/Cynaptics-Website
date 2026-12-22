import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db, hasDb } from "@/db";
import { accounts, rateLimits, sessions, users, verifications } from "@/db/schema";

/** The only Google accounts that may sign in: those the institute gives out. */
export const COLLEGE = "iiti.ac.in";
export const isCollege = (user: { email: string; emailVerified: boolean }) => user.emailVerified && user.email.toLowerCase().endsWith(`@${COLLEGE}`);

const { GOOGLE_CLIENT_ID = "", GOOGLE_CLIENT_SECRET = "", AUTH_HOSTS = "localhost:5173" } = process.env;
const hosts = AUTH_HOSTS.split(",").map((h) => h.trim());
/** False until there is a database and the Google keys are filled in (see .env.example). */
export const canSignIn = Boolean(hasDb && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

const refuse = () => new APIError("FORBIDDEN", { message: "Only institute accounts can sign in", code: "NOT_COLLEGE" });
/** Google's own keys to the account are never used after signing in, so they are not kept. */
const noTokens = async <T extends object>(account: T) => ({ data: { ...account, accessToken: null, refreshToken: null, idToken: null } });

export const auth = betterAuth({
  appName: "Cynaptics Club",
  // At any other address the pages still open, but signing in leads to the first of these.
  baseURL: { allowedHosts: hosts, fallback: `${hosts[0].startsWith("localhost") ? "http" : "https"}://${hosts[0]}` },
  database: drizzleAdapter(db, { provider: "pg", schema: { user: users, session: sessions, account: accounts, verification: verifications, rateLimit: rateLimits } }),
  // Google is the only way in; email and password stay off. `hd` narrows Google's account
  // picker and is checked again in the signed token that comes back.
  socialProviders: canSignIn ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET, hd: COLLEGE, prompt: "select_account", overrideUserInfoOnSignIn: true } } : {},
  // Names on the leaderboard come from Google and cannot be edited here.
  disabledPaths: ["/update-user", "/link-social", "/unlink-account", "/change-email"],
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24, cookieCache: { enabled: true, maxAge: 5 * 60 } },
  rateLimit: { storage: "database" },
  onAPIError: { errorURL: "/login" },
  databaseHooks: {
    user: { create: { before: async (user) => { if (!isCollege(user)) throw refuse(); } } },
    session: {
      create: {
        before: async (session) => {
          const [user] = await db.select().from(users).where(eq(users.id, session.userId));
          if (!user || !isCollege(user)) throw refuse();
        },
      },
    },
    account: { create: { before: noTokens }, update: { before: noTokens } },
  },
  plugins: [nextCookies()],
});
