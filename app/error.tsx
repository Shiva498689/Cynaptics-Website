"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell py-32">
      <h1 className="text-display">This page did not load</h1>
      <p className="mt-6 max-w-[52ch] text-lead text-muted">We could not reach our content. Try again in a moment.</p>
      <button type="button" onClick={reset} className="button mt-10">Try again</button>
    </div>
  );
}
