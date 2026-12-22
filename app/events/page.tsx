import type { Metadata } from "next";
import { ComingSoon } from "@/components/ui";

export const metadata: Metadata = { title: "Events", description: "Events from the Cynaptics Club, coming soon." };

/** The full page waits in page.later.tsx; rename it to page.tsx to bring it back. */
export default function Events() {
  return <ComingSoon title="Events" />;
}
