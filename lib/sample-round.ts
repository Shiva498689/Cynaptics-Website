import type { Ranked, Round, Submission } from "@/db/rounds";
import { judge } from "./score";

/* Made-up students and files for /preview, which shows the two sides of an induction round
   without signing in. The scores and the problems found come from the real check. */

const DAY = 86_400_000;
const IDS = Array.from({ length: 40 }, (_, i) => String(i + 1));
const ANSWERS = Object.fromEntries(IDS.map((id) => [id, Number(id) % 3 ? "real" : "generated"]));
/** A predictions file that gets `wrong` of the forty wrong. */
const file = (wrong: number) => ["id,prediction", ...IDS.map((id, i) => `${id},${i < wrong ? (ANSWERS[id] === "real" ? "generated" : "real") : ANSWERS[id]}`)].join("\n");

const NAMES = ["Student One", "Student Two", "Student Three", "Student Four", "Student Five", "Student Six", "Student Seven", "Student Eight"];
/** Who sent what, oldest first. */
const SENT: [who: number, text: string, note: string][] = [
  [0, file(14), "Baseline from the starter notebook."],
  [1, file(10), "Logistic regression on colour histograms."],
  [2, file(12).replace("id,prediction", "image,label"), "First try."],
  [3, file(7), "ResNet-18, frozen."],
  [4, file(9).split("\n").slice(0, 31).join("\n"), "Small CNN."],
  [2, file(8), "Fixed the column names."],
  [1, file(4), "ResNet-18 fine-tuned for 5 epochs."],
  [5, file(11), "Random forest on frequency features."],
  [0, file(6), "Added flips and crops."],
  [6, file(13), "k-NN on raw pixels."],
  [3, file(3), "Unfroze the last block."],
  [4, `${file(5)}\n40,real`, "Same CNN, more epochs."],
  [0, file(2), "EfficientNet-B0 with test-time flips."],
];

export const VIEWER = "sample-3";
export function sampleRound() {
  const now = Date.now();
  const round: Round = {
    id: 0, slug: "preview", title: "Sample round", heldOn: "2026-12-23", isOpen: true, closesAt: new Date(now + 6 * DAY), metric: "accuracy", dailyLimit: 5, tasks: [], links: [],
    summary: "Tell AI-generated images from real ones. This page is a preview with made-up students and scores.",
    statement: `Some of the images in the test set were taken with a camera. The rest came out of a generative model. Your model has to say which is which.

### The data

| File | What it holds |
|---|---|
| \`train/\` | Labelled images, in one folder per class |
| \`test/\` | Images without labels, named by their id |

### What to submit

A CSV with one row for every test image:

\`\`\`
id,prediction
1,real
2,generated
\`\`\`

### How we look at it

The leaderboard shows accuracy on the test set. We also read your code and your note: **what you tried and what you learned** counts as much as the score.`,
  };
  const submissions: Submission[] = SENT.map(([who, text, note], i) => {
    const { score, issues } = judge("accuracy", text, ANSWERS);
    const club = i === 5 ? [{ by: "club" as const, text: "Your notebook is private. Please share it so that we can read it." }] : [];
    return { id: i + 1, userId: `sample-${who + 1}`, name: NAMES[who], email: `student${who + 1}@example.com`, codeUrl: i % 3 === 1 ? "" : "https://github.com/CynapticsAI", note, fileName: "predictions.csv", score, issues: [...issues, ...club], createdAt: new Date(now - (SENT.length - i) * 0.21 * DAY) };
  }).reverse();
  const board: Ranked[] = NAMES.flatMap((name, who) => {
    const own = submissions.filter((s) => s.name === name && s.score !== null);
    return own.length ? [{ place: 0, name, userId: `sample-${who + 1}`, email: own[0].email, score: Math.max(...own.map((s) => s.score!)), tries: own.length, last: own[0].createdAt }] : [];
  }).sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, place: i + 1 }));
  return { round, submissions, board };
}
