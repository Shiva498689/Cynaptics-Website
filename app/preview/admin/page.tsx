import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { RoundDashboard } from "@/components/admin/round";
import { AdminShell, viewOf } from "@/components/admin/shell";
import { sampleRound } from "@/lib/sample-round";

export const metadata: Metadata = { title: "Preview: admin", robots: { index: false } };

/** The admin dashboard with made-up data. Only there while SHOW_PREVIEW is 1. */
export default async function AdminPreview({ searchParams }: { searchParams: Promise<{ view?: string; student?: string; show?: string }> }) {
  await connection();
  if (process.env.SHOW_PREVIEW !== "1") notFound();
  const { view: wanted, student, show } = await searchParams;
  const view = viewOf(wanted);
  const base = "/preview/admin";
  return (
    <AdminShell email="Preview with made-up data" home={base} round={{ title: "Sample round", base, view }}>
      <RoundDashboard demo {...sampleRound()} students={11} hasKey view={view} base={base} student={student} show={show} />
    </AdminShell>
  );
}
