"use client";

import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  API, EMAIL, KIT, LIMIT, USERNAME, admin as adminCall, health, leaderboard, poll, status as getStatus, submit,
  type AdminState, type Board, type Report, type Status,
} from "@/lib/induction";
import { Network, Terminal, Typed } from "./network";

/* The induction competition, as one page of the site with a tab for each part. The tab is kept
   in the address (#leaderboard, #submit, …) so links and the back button work. */
const TABS = { overview: "Overview", leaderboard: "Leaderboard", submit: "Submit", guide: "Guide", results: "My results" } as const;
type Tab = keyof typeof TABS | "admin";
const HEADS: Record<Tab, [string, string, string]> = {
  overview: ["cynaptics induction --about", "Inductions", "Train an image classifier that recognises objects through blur and noise. The best models earn an interview with the Cynaptics Club."],
  leaderboard: ["cynaptics leaderboard --public", "Leaderboard", "Best accuracy per participant on the public split. Open to everyone."],
  submit: ["cynaptics submit submission.zip", "Submit", "Upload one ZIP with your predictor and trained weights. Your email and username are all we need."],
  guide: ["cynaptics guide", "Guide", "Everything you need to train, package and submit a model."],
  results: ["cynaptics whoami", "My results", "Your attempts, and the report of the run you just made."],
  admin: ["cynaptics console", "Console", "For the organisers. Sign in with your admin email and the console key."],
};
const tabOf = (hash: string): Tab => {
  const t = hash.replace(/^#/, "");
  return t in TABS || t === "admin" ? (t as Tab) : "overview";
};
const pct = (v: number) => `${(100 * v).toFixed(2)}%`;
type Identity = { email: string; username: string };
type Run = { id: string; stage: string; report: Report | null; error: string | null; sha: string; done: boolean };

export function Portal() {
  const [tab, setTab] = useState<Tab>("overview");
  const [board, setBoard] = useState<Board | null>(null);
  const [boardError, setBoardError] = useState("");
  const [me, setMe] = useState<Identity>({ email: "", username: "" });
  const [serverOpen, setServerOpen] = useState<boolean | null>(null);
  // The report of a run made from this page. It lives only here: a refresh clears it.
  const [run, setRun] = useState<Run | null>(null);

  useEffect(() => {
    const sync = () => setTab(tabOf(location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    try {
      const saved = JSON.parse(localStorage.getItem("induction-identity") || "null");
      if (saved?.email) setMe(saved);
    } catch {}
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    const load = () => {
      if (document.hidden) return;
      leaderboard().then((b) => { setBoard(b); setBoardError(""); }, (e: Error) => setBoardError(e.message));
    };
    load();
    const timer = setInterval(load, 30_000);
    document.addEventListener("visibilitychange", load);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, []);

  useEffect(() => {
    if (!API) return setServerOpen(false);
    health().then((h) => setServerOpen(h.open), () => setServerOpen(false));
  }, []);

  // Follow a run until it ends, then refresh the leaderboard.
  useEffect(() => {
    if (!run || run.done) return;
    const timer = setInterval(async () => {
      try {
        const job = await poll(run.id);
        setRun((r) => (r && r.id === run.id ? { ...r, ...job } : r));
        if (job.done) leaderboard().then(setBoard, () => {});
      } catch (e) {
        setRun((r) => (r ? { ...r, done: true, error: (e as Error).message } : r));
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [run?.id, run?.done]);

  const remember = (who: Identity) => {
    setMe(who);
    localStorage.setItem("induction-identity", JSON.stringify(who));
  };
  const go = (to: Tab) => { location.hash = to; };

  const [cmd, title, sub] = HEADS[tab];
  return (
    <div className="ind">
      <section className="grid-lines bg-blue">
        <div className="shell pt-10 lg:pt-14">
          <div key={tab} className="ind-head">
            <Typed>{cmd}</Typed>
            <h1 className="mt-3 display text-display">{title}</h1>
            <p className="mt-4 max-w-[58ch] text-lead">{sub}</p>
          </div>
          <nav aria-label="Induction" className="mt-9 overflow-x-auto">
            <ul className="flex sm:gap-1">
              {([...Object.keys(TABS), "admin"] as Tab[]).map((id) => (
                <li key={id} className="flex">
                  <a href={`#${id}`} aria-current={tab === id ? "page" : undefined} className="ind-tab">
                    {id === "admin" ? "Console" : TABS[id]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <div key={tab} className="ind-panel">
        {tab === "overview" && <Overview board={board} open={serverOpen} go={go} />}
        {tab === "leaderboard" && <Leaderboard board={board} error={boardError} me={me.username} />}
        {tab === "submit" && <Submit me={me} remember={remember} open={serverOpen} run={run} setRun={setRun} go={go} />}
        {tab === "guide" && <Guide />}
        {tab === "results" && <Results me={me} remember={remember} run={run} board={board} />}
        {tab === "admin" && <Console />}
      </div>
    </div>
  );
}

function Overview({ board, open, go }: { board: Board | null; open: boolean | null; go: (t: Tab) => void }) {
  const top = board?.board.slice(0, 3) ?? [];
  return (
    <>
      <section className="shell grid gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:py-24">
        <div>
          <p className="label text-muted">IIT Indore · First-year challenge</p>
          <h2 className="mt-4 display text-title">Can your classifier see through noise?</h2>
          <p className="mt-5 max-w-[52ch] text-lead text-muted">Build a model on your own machine, send it in as a ZIP, and it runs on our GPU against a hidden test set. Your best score goes on the leaderboard.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" className="button" onClick={() => go("submit")}>Submit a model</button>
            <a className="button ind-ghost" href={KIT} download>Download the starter kit</a>
          </div>
          <p className="mt-5 text-sm text-muted" role="status">
            {open === null ? "Checking the evaluation server…" : open ? "Submissions are open." : "Submissions are closed right now. The leaderboard stays open to everyone."}
          </p>
        </div>
        <Terminal title="model — forward pass" footer={<><span># 4 → 6 → 6 → 6 → 3</span><span className="max-sm:hidden">hover or click a neuron</span></>}>
          <p className="ind-cmd"><b>❯</b> logits = model(images)</p>
          <Network />
        </Terminal>
      </section>

      <section className="border-t border-line">
        <dl className="shell grid grid-cols-2 gap-px py-0 md:grid-cols-4">
          {[["Attempts", `${LIMIT} per 24 hours`], ["ZIP size", "300 MB maximum"], ["Ranking", "Accuracy, then macro F1"], ["Shortlist", "Private split decides"]].map(([k, v]) => (
            <div key={k} className="ind-fact"><dt className="label text-muted">{k}</dt><dd className="mt-2 text-heading font-medium">{v}</dd></div>
          ))}
        </dl>
      </section>

      <section className="band border-t border-line">
        <div className="shell">
          <h2 className="display text-title">How it works</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {([["Train your model", "Build a classifier locally and test how it handles distorted images.", "guide"], ["Submit a ZIP", "Package your predictor and trained weights. We run it on a GPU.", "submit"], ["Track your rank", "Your report appears as soon as the run ends. The best score counts.", "leaderboard"]] as const).map(([t, d, to], i) => (
              <li key={t} className="flex">
                <a href={`#${to}`} className="ind-step">
                  <span className="display text-title text-blue">0{i + 1}</span>
                  <span className="mt-4 block text-heading font-medium">{t}</span>
                  <span className="mt-2 block text-muted">{d}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band border-t border-line bg-panel">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="display text-title">Top of the leaderboard</h2>
            <a href="#leaderboard" className="link font-medium">Full leaderboard</a>
          </div>
          <Terminal title="leaderboard — public split" className="mt-8" footer={<><span># accuracy ranks, macro F1 breaks ties</span><span>{board?.frozen ? "frozen" : "live"}</span></>}>
            {!top.length ? <p className="ind-cmd text-muted">Rankings will appear after the first evaluation.</p> : (
              <ol className="ind-podium">
                {top.map((r) => (
                  <li key={r.name}>
                    <span className="display">{r.rank}</span>
                    <b>{r.name}</b>
                    <span>accuracy <em>{r.score.toFixed(2)}%</em></span>
                    <span>macro F1 <em>{r.f1.toFixed(2)}%</em></span>
                  </li>
                ))}
              </ol>
            )}
          </Terminal>
        </div>
      </section>
    </>
  );
}

function Leaderboard({ board, error, me }: { board: Board | null; error: string; me: string }) {
  const [query, setQuery] = useState("");
  const [top, setTop] = useState(false);
  const rows = (board?.board ?? []).slice(0, top ? 5 : undefined).filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section className="shell py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="ind-seg" role="radiogroup" aria-label="Scope" data-right={top || undefined}>
          {["Everyone", "Top 5"].map((name, i) => (
            <button key={name} type="button" role="radio" aria-checked={top === !!i} onClick={() => setTop(!!i)}>{name}</button>
          ))}
        </div>
        <label className="field w-full sm:w-72"><span className="sr-only">Search participants</span>
          <input type="search" placeholder="Find a participant" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      <p className="mt-6 text-sm text-muted" role="status">
        {error || (!board ? "Loading…" : `${rows.length} ${rows.length === 1 ? "participant" : "participants"} · ${board.revealed ? "Final, private split" : board.frozen ? "Frozen" : "Live, updates by itself"}`)}
      </p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line">
        <table className="admin-table tabular-nums">
          <thead><tr><th>Rank</th><th>Participant</th><th className="num">Accuracy</th><th className="num">Macro F1</th></tr></thead>
          <tbody key={String(top)} className="ind-rows">
            {rows.map((r, i) => (
              <tr key={r.name} style={{ "--i": i } as React.CSSProperties} className={me && r.name.toLowerCase() === me.toLowerCase() ? "bg-panel font-semibold" : ""}>
                <td className="font-mono">{String(r.rank).padStart(2, "0")}</td>
                <td className="wrap-anywhere">{r.name}{me && r.name.toLowerCase() === me.toLowerCase() && " (you)"}</td>
                <td className="num">{r.score.toFixed(2)}%</td>
                <td className="num">{r.f1.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        {board && !rows.length && <p className="p-6 text-muted">{query ? "No matching participants." : "No ranked submissions yet."}</p>}
      </div>
    </section>
  );
}

function IdentityFields({ email, username, setEmail, setUsername }: { email: string; username: string; setEmail: (v: string) => void; setUsername: (v: string) => void }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="field">Institute email
        <input required type="email" autoComplete="email" placeholder="you@iiti.ac.in" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">Username
        <input required pattern="[A-Za-z0-9_]{3,24}" placeholder="3–24 letters, digits or _" value={username} onChange={(e) => setUsername(e.target.value)} />
        <small>Shown on the leaderboard. Your email stays private.</small>
      </label>
    </div>
  );
}

function Submit({ me, remember, open, run, setRun, go }: {
  me: Identity; remember: (who: Identity) => void; open: boolean | null; run: Run | null; setRun: (r: Run) => void; go: (t: Tab) => void;
}) {
  const [email, setEmail] = useState(me.email);
  const [username, setUsername] = useState(me.username);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => { setEmail((e) => e || me.email); setUsername((u) => u || me.username); }, [me]);
  useEffect(() => {
    if (!EMAIL.test(email.trim().toLowerCase()) || !API) return setLeft(null);
    const t = setTimeout(() => getStatus(email.trim().toLowerCase()).then((s) => setLeft(s.remaining), () => setLeft(null)), 400);
    return () => clearTimeout(t);
  }, [email, run?.done]);

  const running = !!run && !run.done;
  async function send(e: FormEvent) {
    e.preventDefault();
    const who = { email: email.trim().toLowerCase(), username: username.trim() };
    if (!EMAIL.test(who.email)) return setError("Enter your @iiti.ac.in email.");
    if (!USERNAME.test(who.username)) return setError("Use 3–24 letters, digits or _ for your username.");
    if (!file) return setError("Choose your ZIP first.");
    setBusy(true); setError(""); setLog([]);
    try {
      const id = await submit(file, who.email, who.username, (line) => setLog((l) => (l.at(-1)?.startsWith("Uploading") && line.startsWith("Uploading") ? [...l.slice(0, -1), line] : [...l, line])));
      remember(who);
      setFile(null);
      setRun({ id, stage: "Queued", report: null, error: null, sha: "", done: false });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setDragging(false); if (!busy && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); };
  const blocked = open === false ? "Submissions are closed right now." : running ? "Your last submission is still running." : left === 0 ? "Daily limit reached. Try again later." : "";

  return (
    <section className="shell grid gap-x-16 gap-y-12 py-14 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={send} className="grid content-start gap-6">
        <IdentityFields email={email} username={username} setEmail={setEmail} setUsername={setUsername} />
        <label className={`ind-drop ${dragging ? "is-dragging" : file ? "is-chosen" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
          <span className="display text-heading" aria-live="polite">{dragging ? "Release to choose this ZIP" : file?.name || "Drop your ZIP here or browse"}</span>
          <span className="text-muted">{file && !dragging ? `${(file.size / 1048576).toFixed(2)} MB · click to replace` : "ZIP only · 300 MB maximum"}</span>
          <input type="file" accept=".zip" className="sr-only" disabled={busy} onChange={(e) => { if (e.target.files?.[0]) setFile(e.target.files[0]); e.target.value = ""; }} />
        </label>
        {(error || blocked) && <p role="alert" className="ind-alert">{error || blocked}</p>}
        <div className="flex flex-wrap gap-3">
          <button className="button" disabled={busy || !!blocked || !file}>{busy ? "Submitting…" : "Submit model"}</button>
          {file && !busy && <button type="button" className="button ind-ghost" onClick={() => setFile(null)}>Clear file</button>}
        </div>
        <p className="text-sm text-muted">Your browser checks the ZIP first. The server checks it again, installs your requirements and runs it on the GPU. The ZIP is deleted after the run; only its SHA-256 and your scores are kept.</p>
        {(log.length > 0 || run) && (
          <Terminal title="cynaptics — submit">
            <div className="ind-log">
              {log.map((l, i) => <p key={i}><b>❯</b> {l}</p>)}
              {run && <p><b>❯</b> {run.done ? (run.error ? "Failed" : "Done") : run.stage}{!run.done && <i className="ind-cursor" />}</p>}
              {run?.done && !run.error && <p className="text-blue">Accuracy {pct(run.report!.accuracy)} · <button type="button" className="underline underline-offset-4" onClick={() => go("results")}>open the report</button></p>}
              {run?.error && <p className="ind-log-error">{run.error}</p>}
            </div>
          </Terminal>
        )}
      </form>
      <aside className="grid content-start gap-6">
        <div className="ind-quota">
          <span className="display">{left ?? "–"}</span>
          <div><b>of {LIMIT} attempts left</b><p className="text-sm text-muted">Rolling 24 hours · one run at a time</p></div>
        </div>
        <Terminal title="submission.zip — required">
          <ul className="ind-needs">
            {["predictor.py", "manifest.yaml", "requirements.txt", "weights/"].map((f) => <li key={f}><em>✓</em>{f}</li>)}
            <li className="text-muted"><em>·</em>src/ <i># optional</i></li>
          </ul>
        </Terminal>
        <p className="flex flex-wrap gap-x-6 gap-y-2"><a className="link font-medium" href={KIT} download>Download the starter kit</a><a className="link font-medium" href="#guide">Packaging guide</a></p>
      </aside>
    </section>
  );
}

function ReportView({ r }: { r: Report }) {
  const bars: [string, number][] = [["Accuracy", r.accuracy], ["Macro F1", r.macro_f1], ["Precision", r.precision], ["Recall", r.recall]];
  return (
    <div className="grid gap-8">
      <p className="text-muted">Public split · {r.latency_ms.toFixed(2)} ms per image, including start-up and input processing</p>
      <dl className="grid gap-3">
        {bars.map(([k, v], i) => (
          <div key={k} className="ind-bar" style={{ "--v": v, "--i": i } as React.CSSProperties}>
            <dt>{k}</dt><dd><span /><b>{pct(v)}</b></dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="admin-table ind-matrix tabular-nums">
          <caption className="label p-4 text-left text-muted">Confusion matrix · actual rows, predicted columns</caption>
          <thead><tr><th>Class</th>{r.labels.map((l) => <th key={l} className="num">{l}</th>)}</tr></thead>
          <tbody>
            {r.confusion.map((row, i) => (
              <tr key={i}><th>{r.labels[i]}</th>{row.map((v, j) => <td key={j} className="num" style={{ background: `rgb(63 169 245 / ${(v / Math.max(1, ...row)) * 0.6})` }}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Results({ me, remember, run, board }: { me: Identity; remember: (who: Identity) => void; run: Run | null; board: Board | null }) {
  const [email, setEmail] = useState(me.email);
  const [data, setData] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function look(e?: FormEvent) {
    e?.preventDefault();
    const address = email.trim().toLowerCase();
    if (!EMAIL.test(address)) return setError("Enter your @iiti.ac.in email.");
    setBusy(true); setError("");
    try {
      const s = await getStatus(address);
      setData(s);
      if (s.username) remember({ email: address, username: s.username });
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const first = useRef(true);
  useEffect(() => { if (first.current && me.email) { first.current = false; setEmail(me.email); } }, [me.email]);
  useEffect(() => { if (me.email && API) look(); }, [me.email, run?.done]);
  const rank = data?.username && board?.board.find((r) => r.name.toLowerCase() === data.username!.toLowerCase());

  return (
    <section className="shell grid gap-14 py-14">
      {run && (
        <div>
          <h2 className="display text-title">This run</h2>
          <p className="mt-2 text-sm text-muted">Made from this page. The report is not saved anywhere: refreshing the page clears it.</p>
          <div className="mt-8">
            {!run.done ? <p role="status">{run.stage}<i className="ind-cursor ml-1" /></p> : run.error ? <p className="ind-alert">{run.error}</p> : <ReportView r={run.report!} />}
          </div>
        </div>
      )}
      <div>
        <h2 className="display text-title">Your attempts</h2>
        <form onSubmit={look} className="mt-6 flex flex-wrap items-end gap-3">
          <label className="field w-full sm:w-96">Institute email<input type="email" required placeholder="you@iiti.ac.in" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="button" disabled={busy}>{busy ? "Looking…" : "Show"}</button>
        </form>
        {error && <p role="alert" className="ind-alert mt-5">{error}</p>}
        {data && (
          <>
            <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
              {[["Username", data.username ?? "Not registered"], ["Rank", rank ? `#${rank.rank}` : "None yet"], ["Best accuracy", rank ? `${rank.score.toFixed(2)}%` : "None yet"], ["Attempts left", data.remaining]].map(([k, v]) => (
                <div key={k as string} className="bg-paper p-4 sm:p-5"><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 display text-heading wrap-anywhere">{v}</dd></div>
              ))}
            </dl>
            {data.active && <p className="mt-5" role="status">In progress: {data.active.stage}</p>}
            <ul className="mt-8">
              {!data.history.length && <li className="text-muted">No attempts yet.</li>}
              {data.history.map((h) => (
                <li key={h.id} className="border-t border-line py-4">
                  <div className="flex flex-wrap justify-between gap-x-6">
                    <p className="font-medium">{new Date(h.time * 1000).toLocaleString()}</p>
                    <p className="font-mono">{h.accuracy != null ? `${pct(h.accuracy)} · F1 ${pct(h.f1!)}` : "Failed"}</p>
                  </div>
                  <p className="mt-1 font-mono text-sm text-muted wrap-anywhere">ZIP SHA-256 · {h.sha}</p>
                  {h.error && <p className="mt-1 text-sm whitespace-pre-line text-muted">{h.error}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function Guide() {
  const parts = [["task", "The challenge"], ["package", "Prepare your submission"], ["check", "Run a local check"], ["cli", "Use the terminal"], ["stages", "Competition stages"], ["faq", "Questions"]];
  const [copied, setCopied] = useState(false);
  const command = "python check_submission.py submission";
  return (
    <div className="shell grid gap-12 py-14 lg:grid-cols-[14rem_1fr]">
      <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
        <p className="label text-muted">On this page</p>
        <ul className="mt-3 grid gap-1">{parts.map(([id, t]) => <li key={id}><button type="button" className="py-1 text-left hover:underline" onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })}>{t}</button></li>)}</ul>
      </nav>
      <article className="grid gap-16">
        <section id="task" className="prose">
          <h2>Can your classifier see through noise?</h2>
          <p>Train a model that recognises objects even when an image is blurred, compressed or poorly lit. The starter kit has a sample predictor, 20 practice images and a local checker. Its sample classes only test the interface.</p>
          <p><a href={KIT} download className="button no-underline!">Download the starter kit</a></p>
        </section>
        <section id="package">
          <div className="prose"><h2>Prepare your submission</h2><p>Train on your own machine or in a notebook. Load the trained weights in <code>Predictor(weights_dir, device)</code>. Your <code>predict(images)</code> method receives a batch of RGB images and returns one label per image, in order. List what your code needs in <code>requirements.txt</code>; the server installs it before the run.</p></div>
          <Terminal title="submission.zip" className="mt-6 max-w-xl"><pre className="ind-log">{"submission.zip\n├─ manifest.yaml\n├─ predictor.py\n├─ requirements.txt\n├─ weights/\n└─ src/          # optional"}</pre></Terminal>
        </section>
        <section id="check">
          <div className="prose"><h2>Run a local check</h2><p>From the extracted starter kit, run the checker on your own code. Zip the submission folder once it passes.</p></div>
          <Terminal title="starter_kit — zsh" className="mt-6 max-w-xl">
            <div className="ind-log flex items-center justify-between gap-4"><code><b>❯</b> {command}</code>
              <button type="button" className="text-muted hover:text-ink" onClick={() => navigator.clipboard.writeText(command).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => {})}>{copied ? "Copied" : "Copy"}</button>
            </div>
          </Terminal>
          <p className="mt-4 text-sm text-muted">The checker tests the format on your CPU. Your official result comes from the hidden GPU evaluation.</p>
        </section>
        <section id="cli">
          <div className="prose"><h2>Use the terminal</h2><p>Everything on this page also works from the command line: set your email and username, get the starter kit, check, submit and watch the run, and see the leaderboard.</p></div>
          <Terminal title="cynaptics — terminal" className="mt-6 max-w-xl">
            <pre className="ind-log">{`pip install https://cynaptics-website-phi.vercel.app/induction/cynaptics-0.1.0-py3-none-any.whl
cynaptics login
cynaptics init
cynaptics submit ./cynaptics-starter/submission
cynaptics leaderboard`}</pre>
          </Terminal>
        </section>
        <section id="stages">
          <h2 className="text-heading">Competition stages</h2>
          <ol className="guide-steps mt-8">
            {[["Open submissions", "Compare your scores on the public split."], ["Leaderboard freeze", "Public rankings stop updating."], ["Final results", "Private scores decide the shortlist for interviews."]].map(([t, d]) => <li key={t}><b>{t}</b><p className="text-muted">{d}</p></li>)}
          </ol>
        </section>
        <section id="faq">
          <h2 className="text-heading">Questions</h2>
          <div className="mt-6">
            {[["How does scoring work?", "Accuracy decides the rank. Macro F1 breaks ties, then the earlier submission. The final ranking uses the hidden private split."],
              ["What are the limits?", "Up to three attempts per rolling 24 hours, one running at a time. Keep the ZIP under 300 MB and include all trained weights. Runs that fail because of the platform are not counted."],
              ["What do you keep?", "Your email, your username, the SHA-256 of each ZIP and its scores. The ZIP is deleted after the run, and the detailed report is shown once and not stored."],
              ["Who can take part?", "First-year students at IIT Indore with an institute email. Submit your own work."]].map(([q, a]) => (
              <details key={q} className="ind-faq"><summary>{q}</summary><p className="pb-5 text-muted">{a}</p></details>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}

function Console() {
  const [email, setEmail] = useState("");
  const [key, setKey] = useState("");
  const [state, setState] = useState<AdminState | null>(null);
  const [msg, setMsg] = useState("");
  async function act(action: string) {
    setMsg("");
    try { setState(await adminCall(email.trim().toLowerCase(), key, action)); if (action !== "status") setMsg("Saved"); }
    catch (e) { setMsg((e as Error).message); }
  }
  if (!state)
    return (
      <section className="shell py-14">
        <form onSubmit={(e) => { e.preventDefault(); act("status"); }} className="grid max-w-xl gap-5">
          <label className="field">Organiser email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="field">Console key<input type="password" required autoComplete="current-password" value={key} onChange={(e) => setKey(e.target.value)} /></label>
          <p><button className="button">Open console</button></p>
          {msg && <p role="alert" className="ind-alert">{msg}</p>}
        </form>
      </section>
    );
  return (
    <section className="shell py-14">
      <p className="label text-muted">{state.owner ? "Owner" : "Admin"} · {email}</p>
      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
        {[["Participants", state.users], ["Running now", state.active], ["Submissions", state.paused ? "Paused" : state.registration_open ? "Open" : "Closed in settings"], ["Leaderboard", state.revealed ? "Final" : state.frozen ? "Frozen" : "Live"]].map(([k, v]) => (
          <div key={k as string} className="bg-paper p-4 sm:p-5"><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 display text-heading">{v}</dd></div>
        ))}
      </dl>
      {!state.dataset && <p className="ind-alert mt-6">No test dataset is configured on the server yet.</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="button" onClick={() => act(state.paused ? "resume" : "pause")}>{state.paused ? "Resume" : "Pause"} submissions</button>
        <button type="button" className="button ind-ghost" onClick={() => act(state.frozen ? "unfreeze" : "freeze")}>{state.frozen ? "Unfreeze" : "Freeze"} leaderboard</button>
        {state.owner && <button type="button" className="button ind-ghost" disabled={!state.ended || state.revealed} onClick={() => confirm("Publish the final private split rankings?") && act("reveal")}>Publish final rankings</button>}
        <button type="button" className="button ind-ghost" onClick={() => act("status")}>Refresh</button>
      </div>
      <p className="mt-4" role="status">{msg}</p>
    </section>
  );
}
