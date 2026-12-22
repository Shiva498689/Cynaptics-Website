import type { Metadata } from "next";
import { RoundView } from "../view";

export const metadata: Metadata = { title: "Problem statement", robots: { index: false } };

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <RoundView params={params} view="problem" />;
}
