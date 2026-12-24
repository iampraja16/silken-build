import type { CSSProperties } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { INTRO_TYPE } from "../hero/heroStage";
import { GREETING, SENTENCE_LINES } from "./introCopy";
import type { IntroFrame } from "./introTypes";

const ACCENT = /(\bsee\b)/;

/** Nested spans are fine: the canvas rasterises each text node with its own computed font. */
const withAccent = (line: string) =>
  line.split(ACCENT).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <span key={part} className={INTRO_TYPE.accent}>
        {part}
      </span>
    ),
  );

/**
 * The words of the story, laid out by CSS. The greeting is readable from the first paint; the
 * sentence is never shown here, the canvas draws it as points where these lines sit.
 */
export function IntroText({ frame }: { frame: MotionValue<IntroFrame> }) {
  // A skip fades the greeting out before the headline fades in, so they never overprint
  const opacity = useTransform(frame, (f) => (1 - f.greet) * Math.max(0, 1 - f.skip * 2));

  return (
    <div data-intro-text aria-hidden="true" className="absolute inset-0">
      <motion.p style={{ opacity }} data-intro-greeting className={INTRO_TYPE.greeting}>
        <span className="block" data-intro-rise style={{ "--line": 0 } as CSSProperties}>
          <span data-intro-line="greeting" className={INTRO_TYPE.line}>
            {GREETING}
          </span>
        </span>
      </motion.p>
      <p className={`invisible ${INTRO_TYPE.sentence}`}>
        {SENTENCE_LINES.map((line) => (
          <span key={line} data-intro-line="sentence" className={INTRO_TYPE.line}>
            {withAccent(line)}
          </span>
        ))}
      </p>
    </div>
  );
}
