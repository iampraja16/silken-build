import type { IntroLayout } from "../intro/introTypes.ts";
import { REFERENCE_HALF_WIDTH, type IconTable, type TechIcon } from "./techIconData.ts";

/** The viewport the portrait is placed in, in canvas CSS px. */
export interface Stage {
  layout: IntroLayout;
  width: number;
  height: number;
  /** Head height, hair to chin. */
  head: number;
  eyeY: number;
}

export interface PlacedIcon {
  /** Centre at rest, and the size of its ink box. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** sqrt(width * height). */
  size: number;
  depth: number;
  fromX: number;
  fromY: number;
  exitX: number;
  exitY: number;
}

/** Below this room beside the head (in H), a desktop screen is a portrait tablet. */
const WIDE_FROM = 1.25;
/** |x| up to here is attached to the body and never remapped. */
const BODY = 0.45;
const SPREAD = { min: 0.2, maxWide: 1.35, max: 2.4 } as const;
const MIN_WIDE_SCALE = 0.84;
const MIN_SIZE: Readonly<Record<IntroLayout, number>> = { desktop: 40, compact: 28 };
const MARGIN = 8;
/** Top right corner held by "Skip intro" on compact screens. */
const SKIP_BOX = { width: 120, height: 64 } as const;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const halfWidth = ({ width, head }: Stage) => width / 2 / head;

export function tableFor(stage: Stage): IconTable {
  if (stage.layout === "compact") return "tall";
  return halfWidth(stage) >= WIDE_FROM ? "wide" : "mid";
}

/** How much wider or narrower than composed the space beside the body is. */
export function spreadFactor(stage: Stage): number {
  const table = tableFor(stage);
  const factor = (halfWidth(stage) - BODY) / (REFERENCE_HALF_WIDTH[table] - BODY);
  return clamp(factor, SPREAD.min, table === "wide" ? SPREAD.maxWide : SPREAD.max);
}

export function mapX(x: number, factor: number): number {
  return Math.abs(x) <= BODY ? x : Math.sign(x) * (BODY + (Math.abs(x) - BODY) * factor);
}

/** `aspect` is ink width over ink height: the margins need the real box. */
export function placeIcon(icon: TechIcon, stage: Stage, aspect: number): PlacedIcon {
  const { layout, width, height, head, eyeY } = stage;
  const table = tableFor(stage);
  const factor = spreadFactor(stage);
  const [x, y, relative, depth, fromX, fromY, exitX, exitY] = icon.spots[table];
  const scale = table === "wide" ? clamp(factor, MIN_WIDE_SCALE, 1) : 1;
  const size = Math.max(relative * head * scale, MIN_SIZE[layout]);
  const boxWidth = size * Math.sqrt(aspect);
  const boxHeight = size / Math.sqrt(aspect);
  const centreX = width / 2;
  const atX = clamp(
    centreX + mapX(x, factor) * head,
    MARGIN + boxWidth / 2,
    width - MARGIN - boxWidth / 2,
  );
  let atY = clamp(eyeY + y * head, MARGIN + boxHeight / 2, height - MARGIN - boxHeight / 2);
  const underSkip =
    layout === "compact" &&
    atX + boxWidth / 2 > width - SKIP_BOX.width &&
    atY - boxHeight / 2 < SKIP_BOX.height;
  if (underSkip) atY = SKIP_BOX.height + boxHeight / 2;

  return {
    x: atX,
    y: atY,
    width: boxWidth,
    height: boxHeight,
    size,
    depth,
    fromX: centreX + fromX * head,
    fromY: eyeY + fromY * head,
    exitX: centreX + mapX(exitX, factor) * head,
    exitY: eyeY + exitY * head,
  };
}
