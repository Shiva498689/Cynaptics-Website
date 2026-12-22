import { Core } from "@/components/core";
import { Story } from "@/components/story";
import type { TourStop } from "@/components/tour";
import { getMembers } from "@/db/queries";

export const revalidate = 60;

/** What the club does, one slide each. The pictures are drawings, in public/photos/club. */
const picture = (name: string, alt: string) => ({ src: `/photos/club/${name}.webp`, alt, position: "50% 50%" });
const STOPS: TourStop[] = [
  {
    command: "cynaptics-cli",
    title: "Cynaptics CLI",
    about: "We are the **AI and machine learning club** of **IIT Indore**. We teach the fundamentals in **open workshops**, work on **research**, build **projects** that get used outside the club, and compete at **Inter IIT Tech Meet** and various **hackathons**.",
  },
  {
    command: "cynaptics-cli workshops",
    title: "Workshops",
    about: "Members teach **computer vision**, **language models** and the basics of ML in **hands-on sessions**, open to everyone at IIT Indore.",
    photo: picture("workshops", "Drawing of a workshop: a convolution shown step by step on the hall's screen."),
  },
  {
    command: "cynaptics-cli neural-nexus",
    title: "Neural Nexus",
    about: "Our **flagship event**. **Talks**, **hands-on sessions** and **challenges** for anyone curious about AI, from IIT Indore and beyond.",
    photo: picture("nexus-event", "Drawing of the event: a speaker and a panel on stage, the Neural Nexus screen behind them and a full hall in front."),
  },
  {
    command: "cynaptics-cli activities",
    title: "Club activities",
    about: "**Senior interactions**, **quizzes** and open discussions, where newcomers meet the people already working on AI.",
    photo: picture("activities", "Drawing of a discussion and a quiz question."),
  },
  {
    command: "cynaptics-cli hackathons",
    title: "Hackathons",
    about: "We take part in **hackathons all year round**, on campus and across the country. One problem, one clock, from **first idea** to **working demo**.",
    photo: picture("hackathons", "Drawing of a laptop full of code with a countdown in the corner."),
  },
  {
    command: "cynaptics-cli inter-iit",
    title: "Inter IIT",
    about: "Teams prepare together, then compete at the **Tech Meet**. **Third overall** in **2025** and **2026**, with **6 medals in AI/ML problem statements**: 4 in 2025 and 2 in 2026.",
    photo: picture("tech-meet", "Three Inter IIT trophies on a shelf: the overall one between the xTerra and Ebullient golds."),
  },
  {
    command: "cynaptics-cli projects",
    title: "Project series",
    about: "Small teams take one idea from the **first notebook** to something **people can use**, with seniors to guide them.",
    photo: picture("projects", "Drawing of a notebook becoming a model, then an app."),
  },
  {
    command: "cynaptics-cli research",
    title: "Research",
    about: "We **read papers together**, rebuild them in code and test ideas of our own. Members **publish** in **vision**, **language** and **speech**.",
    photo: picture("research", "Drawing of a paper with an attention map and a loss curve."),
  },
];

export default async function Home() {
  return (
    <>
      <Story stops={STOPS} />
      <Core members={await getMembers("core")} art />
    </>
  );
}
