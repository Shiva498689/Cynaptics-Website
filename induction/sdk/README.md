# cynaptics

The Cynaptics induction challenge from your terminal. It uses the same evaluation server, the
same quota and the same leaderboard as the website's Inductions page.

## Install

Python 3.10 or newer:

```bash
pip install https://cynaptics-website-phi.vercel.app/induction/cynaptics-0.1.0-py3-none-any.whl
```

If `cynaptics` is not found after installing, use `python -m cynaptics`.

## Use it

```bash
cynaptics login                      # your @iiti.ac.in email and a leaderboard username
cynaptics                            # home screen: status and the command for every action
cynaptics init                       # starter kit in ./cynaptics-starter
cynaptics validate ./cynaptics-starter/submission
cynaptics submit ./cynaptics-starter/submission   # uploads, follows the run, prints the report
cynaptics whoami                     # rank, best score, attempts left
cynaptics history
cynaptics leaderboard [--top N]
```

| On the website | In the terminal |
| --- | --- |
| Email and username on the Submit tab | `cynaptics login` (or `--email`, `--username`) |
| Download starter kit | `cynaptics init [folder]` |
| Submit a ZIP | `cynaptics submit [folder or zip]` (`--no-watch` to return at once) |
| Run progress and report | shown live by `submit`; `cynaptics status <id> --watch` |
| My results | `cynaptics whoami`, `cynaptics history` |
| Leaderboard | `cynaptics leaderboard` (no sign-in needed) |
| Guide | `cynaptics info` |

`submit` zips a folder (skipping .env, keys, virtual environments and caches), checks it with
the server's own validator, uploads it in 4 MB pieces and follows the pipeline: Queued, Checking,
Installing, Running on GPU, Scoring. The report prints once at the end and is not stored, as on
the website. Add `--json` to any command for scripts. Colour switches off for pipes and `NO_COLOR`.

Only your email and username are saved locally, in `~/.cynaptics/identity.json`.

## Python and Colab

```python
import cynaptics as cyn
cyn.login("you@iiti.ac.in", "your_name")
cyn.init("/content/starter")
job = cyn.submit("/content/starter/submission")
print(job["report"]["accuracy"])
```

## For organisers: build the wheel

```bash
python induction/sdk/build.py --url https://<evaluation server>
```

This bakes the server address in and writes the wheel to `public/induction/`, where the website
serves it. `CYNAPTICS_URL` or `--url` override the address at run time.
