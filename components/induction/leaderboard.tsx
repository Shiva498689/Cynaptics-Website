"use client";

import { useEffect, useState } from "react";
import type { Standing } from "@/db/rounds";

const EVERY = 10_000;

/** Everyone's best score. It asks again every few seconds while the page is in view. */
export function Leaderboard({ slug, first, live, demo }: { slug: string; first: Standing[]; live: boolean; demo?: boolean }) {
  const [rows, setRows] = useState(first);
  const [lost, setLost] = useState(false);
  // A new submission of the student's own brings a new first list with it.
  useEffect(() => setRows(first), [first]);
  useEffect(() => {
    if (!live || demo) return;
    const ask = async () => {
      if (document.hidden) return;
      try {
        const reply = await fetch(`/api/leaderboard/${slug}`);
        if (!reply.ok) throw new Error(reply.statusText);
        setRows(await reply.json());
        setLost(false);
      } catch {
        setLost(true);
      }
    };
    const timer = setInterval(ask, EVERY);
    document.addEventListener("visibilitychange", ask);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [slug, live, demo]);

  return (
    <>
      <p className="text-sm text-muted" role="status">{lost ? "Connection lost. Trying again." : live ? "Live. Updates by itself." : "Final standings."}</p>
      {rows.length === 0 ? (
        <p className="mt-5 text-muted">No scored submissions yet.</p>
      ) : (
        <table className="mt-4 w-full border-collapse text-left tabular-nums">
          <thead className="label text-muted">
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-medium">#</th>
              <th className="py-2 pr-3 font-medium">Name</th>
              <th className="py-2 pr-3 text-right font-medium">Tries</th>
              <th className="py-2 text-right font-medium">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.name}-${r.place}`} className={`border-b border-line ${r.you ? "bg-panel font-semibold" : ""}`}>
                <td className="py-2.5 pr-3 pl-1">{r.place}</td>
                <td className="py-2.5 pr-3 wrap-anywhere">{r.name}{r.you && " (you)"}</td>
                <td className="py-2.5 pr-3 text-right">{r.tries}</td>
                <td className="py-2.5 pr-1 text-right font-mono">{r.score.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
