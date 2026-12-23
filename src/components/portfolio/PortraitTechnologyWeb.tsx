import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import portrait from "@/assets/praja-cutout.png";
import { ROW_ONE, ROW_TWO, type TechItem } from "./LogoMarquee";

// Three staggered groups balance the portrait, with consistent spacing inside each group.
const POSITIONS = [
  // Languages and learning frameworks: a compact diagonal above the left shoulder.
  [18, 14],
  [31, 11],
  [44, 14],
  [12, 27],
  [25, 24],
  [37, 27],
  // Vision and inference: a descending rhythm on the left.
  [14, 42],
  [27, 40],
  [9, 54],
  [22, 52],
  [12, 66],
  [24, 65],
  [17, 78],
  // Retrieval and infrastructure: a staggered counterweight on the right.
  [76, 15],
  [88, 23],
  [74, 29],
  [87, 37],
  [76, 43],
  [90, 50],
  [79, 56],
  [89, 64],
  [79, 70],
  [86, 79],
];
const TECHNOLOGIES = [...ROW_ONE, ...ROW_TWO].map((item, index) => ({ ...item, index }));
type PortraitFrame = { width: number; height: number };

function TechnologyNode({
  item,
  progress,
  frame,
}: {
  item: TechItem & { index: number };
  frame: PortraitFrame;
  progress: MotionValue<number>;
}) {
  const size = frame.width < 400 ? 40 : 52;
  const [left, top] = POSITIONS[item.index];
  const targetX = (left / 100 - 0.5) * frame.width;
  const targetY = (top / 100 - 0.5) * frame.height;
  const x = useTransform(progress, [0, 1], [0, targetX]);
  const y = useTransform(progress, [0, 1], [0, targetY]);
  const opacity = useTransform(progress, [0.1, 0.45], [0, 1]);
  const scale = useTransform(progress, [0, 1], [0.35, 1]);
  return (
    <motion.li
      title={item.name}
      style={{ x, y, opacity }}
      className="pointer-events-none absolute inset-0"
    >
      <motion.span
        style={{ scale, width: size, height: size }}
        className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
      >
        <img
          src={item.logo}
          alt=""
          loading="lazy"
          draggable={false}
          className="h-full w-full object-contain drop-shadow-[0_2px_3px_rgba(15,23,42,0.06)]"
        />
      </motion.span>
      <span className="sr-only">{item.name}</span>
    </motion.li>
  );
}

export function PortraitTechnologyWeb() {
  const wrap = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [frame, setFrame] = useState<PortraitFrame>({
    width: 0,
    height: 0,
  });
  useEffect(() => {
    const element = wrap.current;
    if (!element) return;
    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      setFrame({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start end", "end start"] });
  const reveal = useTransform(scrollYProgress, [0, 0.3, 0.65, 1], [0, 1, 1, 0]);
  const progress = useTransform(reveal, (value) => (reducedMotion ? 1 : value));
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const [hovering, setHovering] = useState(false);

  const moveCursor = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    cursorX.set(event.clientX - bounds.left + 12);
    cursorY.set(event.clientY - bounds.top + 12);
    setHovering(true);
  };

  return (
    <div
      ref={wrap}
      className="relative isolate mx-auto h-full min-h-[420px] w-full overflow-hidden rounded-lg border border-border bg-secondary/35 touch-pan-y sm:min-h-[500px]"
    >
      <div
        aria-hidden="true"
        className="technical-grid pointer-events-none absolute inset-0 opacity-60"
      />
      <ul aria-label="Technology expertise" className="absolute inset-0 z-10 m-0 list-none p-0">
        {frame.width > 0 &&
          TECHNOLOGIES.map((item) => (
            <TechnologyNode key={item.name} item={item} progress={progress} frame={frame} />
          ))}
      </ul>
      <div
        onPointerMove={moveCursor}
        onPointerLeave={() => setHovering(false)}
        className="absolute inset-x-[12%] bottom-0 top-[4%] z-20 [@media(hover:hover)_and_(pointer:fine)]:cursor-none"
      >
        <img
          src={portrait}
          alt="Praja, IoT & AI Engineer"
          loading="lazy"
          draggable={false}
          className="h-full w-full object-contain object-bottom grayscale transition-[filter] duration-700 hover:grayscale-0"
        />
        <motion.span
          aria-hidden="true"
          style={{ x: cursorX, y: cursorY }}
          animate={{ opacity: hovering ? 1 : 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.15 }}
          className="pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap rounded border border-border bg-ink px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-widest text-background"
        >
          sup folks!
        </motion.span>
      </div>
    </div>
  );
}
