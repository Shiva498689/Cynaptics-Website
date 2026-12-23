import type { Metadata } from "next";
import { Portal } from "@/components/competition/portal";

export const metadata: Metadata = { title: "Inductions", description: "The Cynaptics Club induction challenge: train an image classifier, submit it and climb the leaderboard." };

export default function Induction() {
  return <Portal />;
}
