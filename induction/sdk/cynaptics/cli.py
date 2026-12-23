"""cynaptics: the induction challenge from the terminal. Same server and rules as /induction."""
import argparse
import json
import sys
import time
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

from . import ui
from .client import Client, Error

LIMIT = 3


def _version():
    try:
        return version("cynaptics")
    except PackageNotFoundError:
        return "dev"


def pct(v):
    return "—" if v is None else f"{100 * v:.2f}%"


def when(ts):
    return time.strftime("%d %b %Y %H:%M", time.localtime(ts))


class Styled(Client):
    """The client with the website's look: upload bar and live pipeline."""

    def __init__(self, url, term):
        super().__init__(url)
        self.t = term
        self.frame = 0

    def _uploaded(self, sent, total):
        if self.t.tty:
            self.t.live("  " + self.t.bar(sent / total if total else 1) + self.t.muted(f"  Uploading {sent / 1048576:.1f} / {total / 1048576:.1f} MB"))
            if sent >= total:
                self.t.end_live()

    def _stage(self, job):
        if job["done"]:
            self.t.end_live()
            return
        spin = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"[self.frame % 10] if self.t.unicode else ""
        self.frame += 1
        self.t.live(self.t.pipeline(job["stage"], spin))


def show_report(t, r):
    lines = t.rows([("Accuracy", pct(r["accuracy"])), ("Macro F1", pct(r["macro_f1"])), ("Precision", pct(r["precision"])),
                    ("Recall", pct(r["recall"])), ("Latency", f"{r['latency_ms']:.2f} ms per image")])
    bars = ["  " + t.muted(name.ljust(10)) + t.bar(r[key], 30) for name, key in (("Accuracy", "accuracy"), ("Macro F1", "macro_f1"))]
    t.write(t.panel("Report · public split", lines + [""] + bars))
    labels = r["labels"]
    rows = [[labels[i], *row] for i, row in enumerate(r["confusion"])]
    t.write()
    t.write(t.muted("  Confusion matrix · actual rows, predicted columns"))
    t.write(t.table(rows, [("class", lambda row: row[0], None)] + [(l, (lambda j: lambda row: row[j + 1])(j), None) for j, l in enumerate(labels)]))
    t.write()
    t.note("  This report is shown once and not stored. Save it yourself if you want to keep it.")


def show_board(t, data, me=None):
    rows = data["board"]
    state = "final, private split" if data["revealed"] else "frozen" if data["frozen"] else "live"
    if not rows:
        t.write(t.panel(f"Leaderboard · {state}", ["  " + t.muted("No ranked submissions yet.")]))
        return
    mine = lambda r, s: t.cyan(s, True) if me and r["name"].lower() == me.lower() else t.white(s)
    t.write(t.muted(f"  Leaderboard · {state} · accuracy ranks, macro F1 breaks ties"))
    t.write(t.table(rows, [("#", lambda r: str(r["rank"]).zfill(2), mine), ("participant", lambda r: r["name"], mine),
                           ("accuracy", lambda r: f"{r['score']:.2f}%", mine), ("macro F1", lambda r: f"{r['f1']:.2f}%", mine)]))


def show_me(t, me, board):
    name = me.get("username") or me["chosen_username"]
    rank = next((r for r in board["board"] if r["name"].lower() == name.lower()), None)
    t.write(t.panel("whoami", t.rows([
        ("Email", me["email"]), ("Username", name, None if me.get("username") else "registered on first submission"),
        ("Rank", f"#{rank['rank']}" if rank else "none yet"), ("Best", f"{rank['score']:.2f}%" if rank else "none yet"),
        ("Attempts", f"{me['remaining']} of {LIMIT} left", "rolling 24 hours"),
        ("Running", me["active"]["stage"] if me.get("active") else ""),
        ("Submissions", "open" if me["open"] else "closed"),
    ])))


def show_history(t, rows):
    if not rows:
        t.note("  No attempts yet.")
        return
    tint = lambda r, s: t.paint(s, ui.RED) if r["error"] else t.white(s)
    t.write(t.table(rows, [("time", lambda r: when(r["time"]), None), ("accuracy", lambda r: pct(r["accuracy"]), tint),
                           ("macro F1", lambda r: pct(r["f1"]), tint), ("ZIP SHA-256", lambda r: r["sha"][:16] + "…", None)]))
    for r in rows:
        if r["error"]:
            t.write(t.muted(f"  {when(r['time'])}: ") + t.paint(r["error"].splitlines()[0], ui.RED))


def parser():
    p = argparse.ArgumentParser(prog="cynaptics", description="The Cynaptics induction challenge from your terminal.")
    p.add_argument("--url", help="evaluation server, e.g. https://gpu.example.org (or CYNAPTICS_URL)")
    p.add_argument("--json", action="store_true", help="machine-readable output")
    p.add_argument("--version", action="version", version=f"cynaptics {_version()}")
    sub = p.add_subparsers(dest="command")
    lg = sub.add_parser("login", help="set your institute email and username")
    lg.add_argument("--email")
    lg.add_argument("--username")
    sub.add_parser("logout", help="forget your email and username on this machine")
    sub.add_parser("whoami", help="rank, best score and attempts left")
    sub.add_parser("info", help="rules and limits")
    i = sub.add_parser("init", help="download the starter kit")
    i.add_argument("folder", nargs="?", default="./cynaptics-starter")
    v = sub.add_parser("validate", help="check a submission folder or ZIP locally")
    v.add_argument("path", nargs="?")
    s = sub.add_parser("submit", help="upload a submission and follow it until scored")
    s.add_argument("path", nargs="?")
    s.add_argument("--no-watch", action="store_true", help="return once the upload is queued")
    st = sub.add_parser("status", help="follow a submission by its id")
    st.add_argument("id")
    st.add_argument("--watch", action="store_true")
    sub.add_parser("history", help="your attempts")
    b = sub.add_parser("leaderboard", help="public leaderboard, no sign-in needed")
    b.add_argument("--top", type=int)
    return p


def default_submission():
    for guess in ("./submission", "./cynaptics-starter/submission"):
        if Path(guess).is_dir():
            return guess
    return "./submission"


def ask(t, label, current=None):
    shown = f" [{current}]" if current else ""
    value = input(t.white(f"  {label}{shown}: ")).strip()
    return value or current or ""


def run(args, c, t):
    out = (lambda data: print(json.dumps(data, indent=2))) if args.json else None
    cmd = args.command
    if cmd == "login":
        old = c.identity() or {}
        email = args.email or (None if args.json else ask(t, "Institute email", old.get("email")))
        username = args.username or (None if args.json else ask(t, "Username (shown on the leaderboard)", old.get("username")))
        who = c.login(email or "", username or "")
        return out(who) if out else t.ok(f"Submitting as {who['username']} <{who['email']}>")
    if cmd == "logout":
        c.logout()
        return out({"ok": True}) if out else t.ok("Forgot your email and username on this machine.")
    if cmd == "whoami":
        me = c.me()
        try:
            board = c.leaderboard()
        except Error:
            board = {"board": []}
        return out(me) if out else show_me(t, me, board)
    if cmd == "info":
        lines = t.rows([("Task", "image classification through blur and noise"), ("Attempts", f"{LIMIT} per rolling 24 hours, one at a time"),
                        ("ZIP", "300 MB maximum: predictor.py, manifest.yaml, requirements.txt, weights/"),
                        ("Ranking", "accuracy, then macro F1, then earlier submission"), ("Final", "the hidden private split decides the shortlist"),
                        ("Kept", "email, username, ZIP SHA-256 and scores only"), ("Website", c.site + "/induction")])
        return out({"site": c.site}) if out else t.write(t.panel("cynaptics guide", lines))
    if cmd == "init":
        dest = c.init(args.folder)
        if out:
            return out({"path": str(dest)})
        t.ok(f"Starter kit in {dest}")
        return t.note(f"  Next: cynaptics validate {Path(args.folder) / 'submission'}")
    if cmd == "validate":
        with ui.Spinner(t, "Checking the submission like the server does…"):
            r = c.validate(args.path or default_submission())
        if out:
            return out(r)
        t.ok(f"Valid · {r['size_bytes'] / 1048576:.2f} MB · SHA-256 {r['sha256'][:16]}…")
        for w in r["warnings"]:
            t.write("  " + t.warn(w))
        return
    if cmd == "submit":
        path = args.path or default_submission()
        if not out:
            who = c.identity()
            t.note(f"  Submitting {path} as {who['username'] if who else '?'}")
        job = c.submit(path, watch=not args.no_watch)
        return out(job) if out else finish(t, job)
    if cmd == "status":
        job = c.status(args.id, watch=args.watch)
        return out(job) if out else finish(t, job)
    if cmd == "history":
        rows = c.history()
        return out(rows) if out else show_history(t, rows)
    if cmd == "leaderboard":
        data = c.leaderboard(args.top)
        me = (c.identity() or {}).get("username")
        return out(data) if out else show_board(t, data, me)


def finish(t, job):
    if not job["done"]:
        t.write(t.pipeline(job["stage"]))
        return t.note(f"  Follow it: cynaptics status {job['id']} --watch")
    if job["error"]:
        t.write(t.panel("Submission failed", ["  " + t.paint(line, ui.RED) for line in job["error"].splitlines()], tone=ui.RED))
        return 1
    t.ok("Scored")
    show_report(t, job["report"])


def home(c, t):
    t.banner()
    t.write()
    who = c.identity()
    try:
        health = c.health() if c.url else None
    except Error:
        health = None
    state = "not connected" if not c.url else "unreachable" if health is None else "open" if health["open"] else "closed"
    t.write(t.panel("Cynaptics induction", t.rows([("Submitting as", f"{who['username']} <{who['email']}>" if who else "not set"),
                                                     ("Submissions", state), ("Website", c.site + "/induction")])))
    t.write()
    steps = [("Set email and username", "cynaptics login"), ("Get the starter kit", "cynaptics init"),
             ("Check your submission", "cynaptics validate ./submission"), ("Submit and watch it run", "cynaptics submit ./submission"),
             ("Your rank and attempts", "cynaptics whoami"), ("Leaderboard", "cynaptics leaderboard")]
    t.write("\n".join("  " + t.white(a.ljust(26)) + t.cyan(b) for a, b in steps))


def main(argv=None):
    args = parser().parse_args(argv)
    t = ui.Term(plain=args.json)
    c = Styled(args.url, t)
    try:
        if not args.command:
            return home(c, t) or 0
        if not args.json:
            t.brand(args.command)
        return run(args, c, t) or 0
    except Error as exc:
        if args.json:
            print(json.dumps({"error": str(exc)}))
        else:
            ui.Term(sys.stderr).write(ui.Term(sys.stderr).red("Error: ") + str(exc))
        return 1
    except KeyboardInterrupt:
        return 130
