import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/shell";
import { RoundForm } from "@/components/induction/round-form";
import { getRounds, phaseOf } from "@/db/rounds";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function Admin() {
  const user = await requireAdmin();
  const rounds = await getRounds();
  return (
    <AdminShell email={user.email} home="/admin">
      <h1 className="display text-title">Induction rounds</h1>
      <ul className="mt-7 grid gap-3">
        {rounds.map(({ round, students, sent }) => (
          <li key={round.slug} className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 rounded-xl bg-paper p-5">
            <Link href={`/admin/${round.slug}`} className="link text-xl font-medium">{round.title}</Link>
            <p className="text-muted">{{ draft: "Not open", open: "Open", closed: "Closed" }[phaseOf(round)]}, {students} students, {sent} submissions</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-12 mb-5 display text-heading">New round</h2>
      <div className="max-w-4xl rounded-xl bg-paper p-5 sm:p-7"><RoundForm /></div>
    </AdminShell>
  );
}
