import type { TextPoint } from "./textPoints";

/** Vertical slices used to match a sentence line with the greeting, so paths do not cross. */
const COLUMNS = 60;

export interface TextPair {
  from: TextPoint;
  to: TextPoint;
  /** Position of `to` along its own line, 0 left to 1 right: the writing order. */
  along: number;
}

/** Equal-count slices left to right, each sorted top to bottom. */
function toColumns(points: TextPoint[]): TextPoint[][] {
  const byX = [...points].sort((a, b) => a.x - b.x);
  return Array.from({ length: COLUMNS }, (_, column) =>
    byX
      .slice(
        Math.floor((column * byX.length) / COLUMNS),
        Math.floor(((column + 1) * byX.length) / COLUMNS),
      )
      .sort((a, b) => a.y - b.y),
  );
}

/**
 * One pair per sentence point. Each line is matched against the whole greeting, so a greeting
 * point carries stacked copies, some for each line.
 */
export function pairText(greeting: TextPoint[], sentence: TextPoint[]): TextPair[] {
  const sources = toColumns(greeting);
  const all = sources.flat();
  const lines = new Map<number, TextPoint[]>();
  for (const point of sentence) lines.set(point.line, [...(lines.get(point.line) ?? []), point]);
  if (!all.length) return [];

  return [...lines.values()].flatMap((points) => {
    const xs = points.map((p) => p.x);
    const left = xs.reduce((a, b) => Math.min(a, b));
    const span = xs.reduce((a, b) => Math.max(a, b)) - left || 1;
    return toColumns(points).flatMap((column, i) => {
      const source = sources[i].length ? sources[i] : all;
      return column.map((to, j) => ({
        from: source[Math.floor((j * source.length) / column.length)],
        to,
        along: (to.x - left) / span,
      }));
    });
  });
}
