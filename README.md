# Cynaptics Club website

The site of Cynaptics, the AI and machine learning club of IIT Indore: https://cynaptics-website-phi.vercel.app

It has two halves:

- **Public pages:** Home, Hall of Fame, Projects, Blogs, Roadmap, Events, About and Inductions.
- **Induction rounds:** students sign in with their institute Google account, read a problem statement and submit predictions that are scored on upload, with a live leaderboard. The club runs the rounds from an admin dashboard.

Built with Next.js (App Router), Tailwind CSS, Postgres with Drizzle, and Better Auth.

## Contents

1. [Run it on your computer](#1-run-it-on-your-computer)
2. [See the student pages and the dashboard without an account](#2-see-the-student-pages-and-the-dashboard-without-an-account)
3. [Turn on Google sign-in](#3-turn-on-google-sign-in)
4. [Make yourself an admin](#4-make-yourself-an-admin)
5. [Run an induction round](#5-run-an-induction-round)
6. [Change what the site says](#6-change-what-the-site-says)
7. [Deploy on Vercel](#7-deploy-on-vercel)
8. [When something goes wrong](#8-when-something-goes-wrong)
9. [Where things are](#9-where-things-are)

## 1. Run it on your computer

You need Git and Node.js 22 or later (`node --version` tells you which you have). You don't need to install Postgres.

```bash
git clone https://github.com/CoderSATTY/cynaptics-website.git
cd cynaptics-website
npm install
cp .env.example .env.local
```

Open `.env.local` and set `BETTER_AUTH_SECRET` to a random value. This prints one:

```bash
openssl rand -base64 32
```

Then start the site:

```bash
npm run dev
```

Open http://localhost:5173. This command also starts a small Postgres on port 54329, creates its tables and fills in the club's content the first time. Its data is kept in `.data/`. Stop both with Ctrl+C.

All public pages work now. Sign-in stays closed until step 3.

### Settings in `.env.local`

| Name | What it is | Needed for |
|---|---|---|
| `DATABASE_URL` | Address of the Postgres. The value from `.env.example` is the local one | Sign-in, rounds, admin |
| `BETTER_AUTH_SECRET` | Random secret that protects sessions | Sign-in |
| `AUTH_HOSTS` | Addresses the site is served from, without `https://`, separated by commas. The local one is `localhost:5173` | Sign-in |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Keys from Google, see step 3 | Sign-in |
| `ADMIN_EMAILS` | Institute emails that may open `/admin`, separated by commas | Admin |
| `SHOW_PREVIEW` | `1` shows the sample pages of step 2 | Preview only |

Never commit `.env.local`; Git already ignores it. Restart `npm run dev` after changing it.

## 2. See the student pages and the dashboard without an account

Set `SHOW_PREVIEW=1` in `.env.local` and restart. Both sides of a round then open with made-up data, and nothing you do there is saved:

- http://localhost:5173/preview/student is what a student sees: the welcome message, then the problem statement, leaderboard and submissions pages.
- http://localhost:5173/preview/admin is the dashboard of one round.

Leave `SHOW_PREVIEW` empty on the live site.

## 3. Turn on Google sign-in

Only verified `@iiti.ac.in` accounts are let in. To get the two Google keys:

1. Open the [Google Cloud console](https://console.cloud.google.com/), and create or choose a project.
2. Under **APIs & Services**, set up the OAuth consent screen with the club's name and a contact email.
3. Under **Credentials**, create an **OAuth client ID** of type **Web application**.
4. Add this authorised redirect URI, exactly:
   ```
   http://localhost:5173/api/auth/callback/google
   ```
5. Copy the client ID and the client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local`, and restart.

http://localhost:5173/login now lets you continue with Google.

## 4. Make yourself an admin

1. Put your institute email in `ADMIN_EMAILS`. For several admins, separate the emails with commas:
   ```
   ADMIN_EMAILS=first@iiti.ac.in,second@iiti.ac.in
   ```
2. Restart, and sign in with that account.
3. Open http://localhost:5173/admin.

There is no admin password and no link to the dashboard on the site. Anyone else who opens `/admin` gets "page not found". To remove an admin, take their email out and restart.

## 5. Run an induction round

### Make the round

At `/admin`, fill in **New round**:

| Field | What to put |
|---|---|
| Title | For example "Induction 2027". The round's address is made from it and doesn't change later |
| One or two lines about it | Shown to everyone on the Inductions page |
| Problem statement | Written in Markdown. Students see it after signing in, so put the dataset link here |
| Scored by | Accuracy, Macro F1 or RMSE. For RMSE, lower is better |
| Submissions a day | How many files one student may send in 24 hours |
| Closes at | Indian time. Submitting stops by itself |
| Answer key | A CSV, see below. Students never see it |
| Open to students | Tick when the round should start |

You can save a round without opening it, and change everything except its address later under **Settings**.

### Files

The answer key and the students' files have the same form, up to 500 KB, with one row for each id in the test set:

```csv
id,prediction
1,cat
2,dog
```

A file with a missing, repeated or unknown id gets no score, and the student is told what is wrong. Until you add an answer key, files are checked but not scored. A new key or a different metric scores every submission again.

### The dashboard of a round

| Page | What it is for |
|---|---|
| Overview | The state of the round at a glance |
| Leaderboard | Every student's best score |
| Submissions | Each file with its score, code link and issues. Download the file, or tell the student about an issue; they see your note next to that submission |
| Settings | The form above, for this round |

### What students do

They open **Inductions** in the title bar, sign in and get a welcome message. Three pages follow: **Problem statement**, **Leaderboard** and **Submissions**, where they add their code link and upload predictions.

## 6. Change what the site says

| To change | Edit |
|---|---|
| Projects, trophies and medals, members | `db/content.ts` |
| Roadmap | `lib/roadmap.ts` |
| Title bar and contact links | `lib/site.ts` |
| Pictures | `public/`. Give a changed picture a new file name, or browsers keep showing the old one |

After editing `db/content.ts`, copy it into the database while `npm run dev` is running in another terminal:

```bash
npm run db:seed
```

This is safe to repeat. It replaces the entries that are in `db/content.ts` and leaves students, rounds made in the dashboard and submissions alone.

After changing the tables in `db/schema.ts`, run `npm run db:generate` and then `npm run db:migrate`.

## 7. Deploy on Vercel

### How updates go live

This repository is connected to Vercel, so there is nothing to run by hand:

| What you do | What happens |
|---|---|
| Push to `main` | Vercel builds it and updates https://cynaptics-website-phi.vercel.app |
| Push to another branch, or open a pull request | Vercel builds a separate preview with its own link. The live site doesn't change |
| The build fails | The live site stays on the last working version. The reason is in the deployment's build log on Vercel |

For anything bigger than a typo, work on a branch, look at its preview, then merge it into `main`:

```bash
git switch -c my-change
npm run typecheck && npm run build
git add -A
git commit -m "Say what changed"
git push -u origin my-change
```

To undo a bad update, open the project on Vercel, choose the last good deployment under **Deployments** and pick **Instant Rollback**. Then fix or revert the commit on `main`.

The two parts below are for setting up a new Vercel project from this repository.

### Only the public pages

No database is needed. Without `DATABASE_URL` the site shows the content of `db/content.ts`, and sign-in stays closed.

1. Import the repository in Vercel. The framework is already set in `vercel.json`.
2. Add two environment variables: `BETTER_AUTH_SECRET`, with a new random value, and `AUTH_HOSTS`, with the site's address such as `example.vercel.app`.
3. Deploy.

### With sign-in, rounds and the dashboard

1. Create a Postgres database, for example on Neon or Supabase, and copy its pooled connection string.
2. Create the tables and add the content, before you give Vercel the address:
   ```bash
   DATABASE_URL='<connection string>' npm run db:migrate
   DATABASE_URL='<connection string>' npm run db:seed
   ```
3. In the Google client from step 3, add a second redirect URI:
   ```
   https://<site address>/api/auth/callback/google
   ```
4. In Vercel, also set `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ADMIN_EMAILS`, then redeploy from **Deployments**. New variables only reach new deployments.

Run `db:migrate` against that database again whenever a new file appears in `db/migrations`.

## 8. When something goes wrong

| What you see | What to do |
|---|---|
| "Address already in use", port 5173 or 54329 | The site is already running in another terminal. Stop it there first |
| The login page says sign-in opens soon | `DATABASE_URL` or one of the Google keys is empty, or you haven't restarted |
| Google says `redirect_uri_mismatch` | The redirect URI in the Google client must match the address in your browser exactly, including `http` or `https` |
| `/admin` says page not found after signing in | Your email isn't in `ADMIN_EMAILS`, or you haven't restarted or redeployed |
| Your edits to `db/content.ts` don't show | Run `npm run db:seed` |
| You want to start again with an empty local database | Stop the site and delete `.data/`. This removes all local rounds and submissions |

## 9. Where things are

| Path | What it holds |
|---|---|
| `app/` | Pages, the dashboard at `app/admin` and the API routes |
| `components/` | Interface parts, by area |
| `db/` | Tables, migrations, queries and the starting content |
| `lib/` | Sign-in, scoring, the roadmap and small helpers |
| `public/` | Pictures, trophies and cursors |
| `scripts/` | Database commands and the trophy cabinet renderer |

Before you push a change, run `npm run typecheck` and `npm run build`.
