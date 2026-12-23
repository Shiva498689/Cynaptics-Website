/* The induction competition: where its data lives and how the page talks to it.
   The leaderboard is read straight from Supabase with the publishable key. Only submissions
   go to the evaluation server on the GPU machine. */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://cexrhtxpbhvngkcwidon.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_qttNkqdHPId7o9HB0e9sew_7fJ6sGug";
/** Address of the evaluation server, without a trailing slash. Empty until the GPU VM is up. */
export const API = (process.env.NEXT_PUBLIC_INDUCTION_API || "").replace(/\/$/, "");
export const KIT = "/induction/starter_kit.zip";
export const LIMIT = 3;

export type Row = { name: string; rank: number; score: number; f1: number };
export type Board = { board: Row[]; frozen: boolean; revealed: boolean };
export type Attempt = { id: string; sha: string; time: number; error: string | null; accuracy: number | null; f1: number | null };
export type Status = { username: string | null; history: Attempt[]; remaining: number; active: { id: string; stage: string } | null; open: boolean };
export type Report = {
  accuracy: number; macro_f1: number; weighted_f1: number; precision: number; recall: number;
  latency_ms: number; labels: string[]; confusion: number[][];
};
export type Job = { stage: string; done: boolean; report: Report | null; error: string | null; sha: string };
export type AdminState = {
  role: string; owner: boolean; ended: boolean; paused: boolean; frozen: boolean; revealed: boolean;
  users: number; active: number; dataset: boolean; registration_open: boolean;
};

export const EMAIL = /^[^@\s]+@iiti\.ac\.in$/;
export const USERNAME = /^[A-Za-z0-9_]{3,24}$/;

export async function leaderboard(): Promise<Board> {
  const reply = await fetch(`${SUPABASE_URL}/rest/v1/rpc/induction_public_leaderboard`, {
    method: "POST", cache: "no-store", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" }, body: "{}",
  });
  if (!reply.ok) throw new Error("The leaderboard is unavailable right now.");
  return (await reply.json()) ?? { board: [], frozen: false, revealed: false };
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API) throw new Error("The evaluation server is not connected yet.");
  let reply: Response;
  try {
    reply = await fetch(`${API}/api/v1${path}`, { cache: "no-store", ...init });
  } catch {
    throw new Error("Could not reach the evaluation server. Try again in a minute.");
  }
  const body = await reply.json().catch(() => null);
  if (!reply.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Request failed. Please try again.");
  return body as T;
}
const post = <T,>(path: string, data: unknown) => call<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

export const health = () => call<{ ok: boolean; open: boolean; dataset: boolean }>("/health");
export const status = (email: string) => post<Status>("/status", { email });
export const poll = (id: string) => call<Job>(`/jobs/${id}`);
export const admin = (email: string, key: string, action: string) => post<AdminState>("/admin", { email, key, action });

/** The same checks the server makes first, done here so a bad ZIP costs nothing. Returns its SHA-256. */
export async function checkZip(file: File) {
  if (!/\.zip$/i.test(file.name) || file.size > 300 * 1024 ** 2) throw new Error("Choose a ZIP up to 300 MB.");
  const bytes = await file.arrayBuffer();
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(bytes);
  const entries = Object.values(zip.files);
  if (entries.length > 200) throw new Error("Keep the archive under 201 entries.");
  const seen = new Set<string>();
  const names: string[] = [];
  for (const f of entries) {
    const path = (f as unknown as { unsafeOriginalName?: string }).unsafeOriginalName || f.name;
    if (/(^\/|\\|:|\0|(^|\/)\.{1,2}(\/|$))/.test(path) || seen.has(path.toLowerCase())) throw new Error("Remove unsafe or duplicate file paths.");
    seen.add(path.toLowerCase());
    if (!f.dir && !/^__MACOSX\//.test(path) && !path.endsWith(".DS_Store")) names.push(path);
  }
  const root = names.find((n) => /^([^/]+\/)?predictor\.py$/.test(n))?.slice(0, -12);
  if (root == null) throw new Error("Add predictor.py at the root or in one wrapping folder.");
  for (const name of ["manifest.yaml", "requirements.txt"]) if (!names.includes(root + name)) throw new Error(`Missing ${name}`);
  if (!names.some((n) => n.startsWith(root + "weights/"))) throw new Error("Add trained weights under weights/.");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Checks, uploads in 4 MiB pieces and queues the ZIP. Returns the job to follow. */
export async function submit(file: File, email: string, username: string, progress: (line: string) => void) {
  progress("Checking ZIP locally…");
  const sha = await checkZip(file);
  const job = await post<{ id: string; chunk: number }>("/uploads", { email, username, sha, size: file.size });
  for (let start = 0, n = 0; start < file.size; start += job.chunk, n++) {
    progress(`Uploading ${Math.floor((start / file.size) * 100)}%`);
    await call(`/uploads/${job.id}/${n}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file.slice(start, start + job.chunk) });
  }
  progress("Uploading 100%");
  await post(`/uploads/${job.id}/complete`, {});
  return job.id;
}
