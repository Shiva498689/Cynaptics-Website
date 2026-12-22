/* The pixel lettering the name is first drawn in: five rows of squares per letter. */
const GLYPHS: Record<string, string[]> = {
  A: [".##.", "#..#", "####", "#..#", "#..#"],
  B: ["###.", "#..#", "###.", "#..#", "###."],
  C: [".##.", "#..#", "#...", "#..#", ".##."],
  E: ["####", "#...", "###.", "#...", "####"],
  F: ["####", "#...", "###.", "#...", "#..."],
  H: ["#..#", "#..#", "####", "#..#", "#..#"],
  I: ["#", "#", "#", "#", "#"],
  L: ["#...", "#...", "#...", "#...", "####"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"],
  P: ["###.", "#..#", "###.", "#...", "#..."],
  S: [".###", "#...", ".##.", "...#", "###."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#..#", "#..#", "#..#", "#..#", ".##."],
  Y: ["#...#", ".#.#.", "..#..", "..#..", "..#.."],
};

/** A word's lit squares, left to right, with one empty column between letters. */
export function pixels(word: string) {
  let left = 0;
  const squares = [...word].flatMap((letter) => {
    const rows = GLYPHS[letter];
    const from = left;
    left += rows[0].length + 1;
    return rows.flatMap((row, y) => [...row].flatMap((on, x) => (on === "#" ? [{ x: from + x, y }] : [])));
  });
  return { width: left - 1, squares: squares.sort((a, b) => a.x - b.x || a.y - b.y) };
}
