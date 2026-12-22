import type { Metadata } from "next";
import { Hall } from "@/components/hall/hall";

export const metadata: Metadata = { title: "Hall of Fame", description: "Medals won by the Cynaptics Club, IIT Indore, at Inter IIT Tech Meet and in its AI/ML problem statements." };
export const revalidate = 60;

/** Change "shelf-octagon" to "shelf" for the cabinet with three rows. */
export default function HallOfFame() {
  return <Hall design="shelf-octagon" />;
}
