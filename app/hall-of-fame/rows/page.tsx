import type { Metadata } from "next";
import { Hall } from "@/components/hall/hall";

/** The other cabinet, kept ready to compare. Nothing links here. */
export const metadata: Metadata = { title: "Hall of Fame, rows", robots: { index: false } };
export const revalidate = 60;

export default function RowsHallOfFame() {
  return <Hall design="shelf" />;
}
