# Cynaptics Club website

The site of Cynaptics, the AI and machine learning club of IIT Indore. It holds the public pages and the induction rounds: a problem statement, submissions scored on upload, a live leaderboard and an admin dashboard.

Next.js (App Router), Tailwind CSS, Postgres with Drizzle, and Better Auth with Google sign-in for `@iiti.ac.in` accounts.

## Run it locally

Needs Node 22 or later. No Postgres install is needed; `npm run dev` starts a local one.

```bash
npm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET
npm run dev                  # http://localhost:5173
```

The first time, fill the database from a second terminal while `npm run dev` is running:

```bash
npm run db:migrate
npm run db:seed
```

## Deploy on Vercel

1. Create a Postgres database (Neon or Supabase) and copy its pooled connection string.
2. Create the tables and add the content. Do this before the first deploy, because the build reads the database:
   ```bash
   DATABASE_URL='<connection string>' npm run db:migrate
   DATABASE_URL='<connection string>' npm run db:seed
   ```
3. Import the repository in Vercel and add these environment variables:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | The connection string |
   | `BETTER_AUTH_SECRET` | A new random value: `openssl rand -base64 32` |
   | `AUTH_HOSTS` | The site's address without `https://`, such as `example.vercel.app` |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the Google Cloud console, OAuth client ID (Web application) |
   | `ADMIN_EMAILS` | Institute emails that may open `/admin`, separated by commas |

4. In the Google client, add the redirect URI `https://<site address>/api/auth/callback/google`.

Leave `SHOW_PREVIEW` unset in production. Run `db:migrate` again whenever a new file appears in `db/migrations`.

## Where things are

| Path | What it holds |
|---|---|
| `app/` | Pages, `/admin` and the API routes |
| `components/` | Interface parts, by area |
| `db/` | Tables, migrations, queries and the starting content |
| `lib/` | Sign-in, scoring and small helpers |
| `public/` | Pictures, trophies and cursors |
| `scripts/` | Database commands and the trophy cabinet renderer |

`/preview/student` and `/preview/admin` show both sides of an induction round with made-up data when `SHOW_PREVIEW=1`.
