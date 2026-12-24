import { motion, type MotionValue } from "framer-motion";
import type { IntroFrame } from "../intro/introTypes";
import { HEADLINE_ID, HEADLINE_LINES, LINE_MASK } from "./heroStage";
import { useHeadlineLineStyle } from "./introMotion";

interface HeadlineLineProps {
  frame: MotionValue<IntroFrame>;
  index: number;
}

function HeadlineLine({ frame, index }: HeadlineLineProps) {
  const style = useHeadlineLineStyle(frame, index);
  return (
    <span className={LINE_MASK}>
      <motion.span style={style} className="block">
        {HEADLINE_LINES[index]}
      </motion.span>
    </span>
  );
}

export function HeroHeadline({
  frame,
  className,
}: {
  frame: MotionValue<IntroFrame>;
  className: string;
}) {
  // Focus lands here when the skip button disappears while it is focused
  return (
    <h1 id={HEADLINE_ID} tabIndex={-1} className={`${className} outline-none`}>
      <HeadlineLine frame={frame} index={0} /> <HeadlineLine frame={frame} index={1} />{" "}
      <HeadlineLine frame={frame} index={2} />
    </h1>
  );
}
