# Induction evaluation server

## On Modal (current setup: nothing runs until someone submits)

```bash
cd induction
modal deploy modal_app.py                      # evaluations on a T4 GPU (needs Modal billing)
CYNAPTICS_GPU=none modal deploy modal_app.py   # evaluations on CPU
```

Live address: https://shivadubey--cynaptics-induction-web.us-east.modal.run

- The Modal Secret `cynaptics-induction` holds SUPABASE_SECRET_KEY, SPLIT_SEED, ADMIN_KEY and OWNER_KEY.
  CYNAPTICS_TEST_OPEN=1 opens submissions outside the dates: rehearsals only, remove it before launch.
- The hidden test set goes in the Volume `cynaptics-dataset`: an `images/` folder, a `truth.csv`
  (`image_id,label`) and a `dataset.json` such as
  `{"images": "images", "truth": "truth.csv", "labels": ["cat", "dog"]}`.
  Replace it with `modal volume put -f cynaptics-dataset <local path> /<remote path>`.
- `modal app logs cynaptics-induction` shows every evaluation stage live.

## On a GPU VM (alternative)

The website's `/induction` page shows the competition. The leaderboard is read straight from
Supabase, so it works without this server. This server only takes submissions: it reassembles
the ZIP, validates it, installs its `requirements.txt` into a fresh virtual environment, runs it
on the GPU against the hidden test set and records the scores.

What is stored (Supabase, table `induction_users`): email, username, and per attempt the ZIP's
SHA-256, its time and [accuracy, macro F1] on the public and private splits. The ZIP and the
work folder are deleted after each run. The detailed report is kept in memory for one hour so
the page that submitted it can show it; it is never written to the database.

## One-time Supabase setup

Run `schema.sql` in the SQL Editor of the project in `settings.json`.

## On the VM

Python 3.11 or later with a GPU build of PyTorch (CUDA or ROCm) installed system-wide; each
submission's venv inherits it.

```bash
cd induction
python -m pip install -r requirements.txt
cp .env.example .env        # fill in SUPABASE_SECRET_KEY, SPLIT_SEED, ADMIN_KEY, OWNER_KEY
uvicorn server.app:api --host 0.0.0.0 --port 8000
```

In `settings.json` set:
- `images`: folder of the hidden test images, `truth`: CSV with `image_id,label`, `labels`: ordered class list
- `origins`: the website addresses allowed to call the server
- `registration_open`: true when submissions should open (also needs the time to be between `start` and `end`)
- `device`: `auto` uses the GPU when PyTorch sees one

Serve it over HTTPS (for example behind Caddy or a Cloudflare tunnel) and set
`NEXT_PUBLIC_INDUCTION_API` on the website (Vercel) to that address.

Submitted code runs as the server's user. Use a disposable VM that holds nothing else of value.

## Tests

```bash
python -m unittest discover -s tests -t .
```
