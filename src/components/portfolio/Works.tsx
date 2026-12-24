import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDownRight, ArrowUpRight, X } from "lucide-react";
import portrait from "@/assets/praja-cutout.webp";
import { PROJECTS, type ProjectItem } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { pauseSmoothScroll, resumeSmoothScroll, scrollToTarget } from "@/lib/smooth-scroll";
import { CapabilityRotor } from "./three/CapabilityRotor";
import { ProjectVisual } from "./ProjectVisuals";

const EASE = [0.22, 1, 0.36, 1] as const;

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const ACCENT_DOT: Record<ProjectItem["accent"], string> = {
  cyan: "bg-[#0EA5C6]",
  amber: "bg-[#D98B1F]",
  violet: "bg-[#7C5CFC]",
  emerald: "bg-[#10B981]",
};

/** Endless seal spin that stops off screen and resumes from the angle it stopped at. */
function useSealSpin(spinning: boolean) {
  const rotate = useMotionValue(0);
  useEffect(() => {
    if (!spinning) return;
    const from = rotate.get() % 360;
    const controls = animate(rotate, [from, from + 360], {
      duration: 24,
      ease: "linear",
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [spinning, rotate]);
  return rotate;
}

function ScrollCoupledSealRing({
  sectionRef,
  spin,
}: {
  sectionRef: React.RefObject<HTMLElement | null>;
  spin: MotionValue<number>;
}) {
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.28,
  });
  const scrollRotate = useTransform(smoothScroll, [0, 1], [0, 540]);

  return (
    <motion.div
      aria-hidden="true"
      style={{ rotate: scrollRotate }}
      className="absolute inset-0 will-change-transform"
    >
      <motion.svg
        viewBox="0 0 140 140"
        aria-hidden="true"
        className="h-full w-full"
        style={{ rotate: spin }}
      >
        <defs>
          <path
            id="praja-seal-ring"
            d="M 70, 70 m -52, 0 a 52,52 0 1,1 104,0 a 52,52 0 1,1 -104,0"
          />
        </defs>
        <text
          fill="#2D313B"
          fontSize="8.8"
          fontFamily="var(--font-mono, monospace)"
          letterSpacing="3.3"
        >
          <textPath href="#praja-seal-ring" startOffset="0%">
            PRAJA • AIOT • EDGE SYSTEMS •
          </textPath>
        </text>
      </motion.svg>
    </motion.div>
  );
}

function CircularSpinningSeal({
  reducedMotion,
  scrollCoupled,
  sectionRef,
}: {
  reducedMotion: boolean;
  scrollCoupled: boolean;
  sectionRef: React.RefObject<HTMLElement | null>;
}) {
  const sealRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sealRef, { margin: "200px" });
  const spin = useSealSpin(inView && !reducedMotion);

  return (
    <div
      ref={sealRef}
      className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white shadow-[0_10px_30px_-16px_rgba(10,12,18,0.18)] sm:h-36 sm:w-36"
      aria-label="Praja AIoT Edge Systems seal"
    >
      {scrollCoupled ? (
        <ScrollCoupledSealRing sectionRef={sectionRef} spin={spin} />
      ) : (
        <motion.svg
          viewBox="0 0 140 140"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          style={{ rotate: spin }}
        >
          <defs>
            <path
              id="praja-seal-ring"
              d="M 70, 70 m -52, 0 a 52,52 0 1,1 104,0 a 52,52 0 1,1 -104,0"
            />
          </defs>
          <text
            fill="#2D313B"
            fontSize="8.8"
            fontFamily="var(--font-mono, monospace)"
            letterSpacing="3.3"
          >
            <textPath href="#praja-seal-ring" startOffset="0%">
              PRAJA • AIOT • EDGE SYSTEMS •
            </textPath>
          </text>
        </motion.svg>
      )}

      <div className="relative z-10 flex items-center justify-center">
        <CapabilityRotor variant="stamp" size={76} />
      </div>
    </div>
  );
}

interface ProjectCardContentProps {
  project: ProjectItem;
  triggerBtnRef: React.RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
}

function ProjectCardContent({ project, triggerBtnRef, onOpen }: ProjectCardContentProps) {
  return (
    <>
      {/* Left pane (~44%): Technical Visual + Clean Identity Overlay */}
      <div className="relative p-3 pb-0 md:w-[44%] md:shrink-0 md:p-3.5 md:pr-0">
        <div className="relative h-60 w-full overflow-hidden rounded-xl border border-black/10 bg-[#080A10] md:h-full md:min-h-[402px]">
          <ProjectVisual
            type={project.visual}
            mode="card"
            className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.025]"
          />

          {/* Top domain pill */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-2 rounded-full border border-white/14 bg-[#06070B]/75 px-3 py-1 backdrop-blur-md">
            <span className={`h-1.5 w-1.5 rounded-full ${ACCENT_DOT[project.accent]}`} />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/85">
              {project.domain}
            </span>
          </div>

          {/* Bottom title identity overlay */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#06070B]/92 via-[#06070B]/55 to-transparent px-4 pb-4 pt-12">
            <h3 className="font-sans text-2xl font-semibold tracking-[-0.03em] text-white md:text-[1.7rem]">
              {project.title}
            </h3>
            <p className="mt-0.5 text-xs text-white/68">{project.subtitle}</p>
          </div>
        </div>
      </div>

      {/* Right pane (~56%): Editorial Index, Lead, See Case CTA & Takeaway */}
      <div className="flex flex-1 flex-col justify-between p-6 md:p-9">
        <div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#6B7280]">
              ({project.index})
            </span>
            <span className="rounded-full border border-black/[0.08] bg-white/85 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#4B5563]">
              {project.org}
            </span>
          </div>

          <p className="mt-4 max-w-lg font-sans text-lg font-semibold leading-[1.3] tracking-[-0.025em] text-[#0D0F14] sm:text-xl md:text-[1.42rem]">
            {project.lead}
          </p>

          <div className="mt-6">
            <button
              ref={triggerBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen();
              }}
              aria-label={`See Case study for ${project.title}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#0D0F14] underline decoration-black/35 underline-offset-[5px] transition-colors hover:decoration-black focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3F4F7]"
            >
              <span>See Case</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* Bottom row: Stack tags left + Concise takeaway right */}
        <div className="mt-8 flex flex-col justify-between gap-5 border-t border-black/[0.08] pt-5 sm:flex-row sm:items-end">
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-black/[0.08] bg-white/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#374151]"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="flex max-w-[250px] items-start gap-2 sm:text-right">
            <ArrowDownRight
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6B7280]"
            />
            <p className="text-xs leading-relaxed text-[#4B5563]">{project.takeaway}</p>
          </div>
        </div>
      </div>
    </>
  );
}

interface StickyCardItemProps {
  project: ProjectItem;
  index: number;
  total: number;
  deckProgress: MotionValue<number>;
  onSelect: (project: ProjectItem, triggerEl: HTMLButtonElement | null) => void;
}

function StickyCardItem({ project, index, total, deckProgress, onSelect }: StickyCardItemProps) {
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const isLast = index === total - 1;

  // Card stays 100% crisp (#F3F4F7, scale 1, y 0, veil 0) until NEXT card enters over it,
  // then tucks decisively back (scale 0.89, y -18px, dim 0.16) for tactile deck contrast
  const rangeStart = Math.min(0.95, (index + 0.52) / total);
  const rangeEnd = Math.min(1, (index + 1.42) / total);

  const scale = useTransform(
    deckProgress,
    [0, rangeStart, rangeEnd],
    isLast ? [1, 1, 1] : [1, 1, 0.89],
  );
  const y = useTransform(deckProgress, [0, rangeStart, rangeEnd], isLast ? [0, 0, 0] : [0, 0, -18]);
  const dimOpacity = useTransform(
    deckProgress,
    [0, rangeStart, rangeEnd],
    isLast ? [0, 0, 0] : [0, 0, 0.16],
  );

  const stickyTopPx = 84 + index * 14;
  const handleOpen = () => onSelect(project, triggerBtnRef.current);

  return (
    <div style={{ top: `${stickyTopPx}px`, zIndex: 10 + index }} className="md:sticky">
      <motion.article
        style={{ scale, y }}
        onClick={handleOpen}
        className="group relative mx-auto flex w-full max-w-5xl origin-top cursor-pointer flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F3F4F7] shadow-[0_24px_64px_-28px_rgba(10,12,18,0.26),0_1px_2px_rgba(10,12,18,0.04)] transition-colors duration-300 will-change-transform hover:border-black/[0.18] md:min-h-[430px] md:flex-row"
      >
        {!isLast && (
          <motion.div
            aria-hidden="true"
            style={{ opacity: dimOpacity }}
            className="pointer-events-none absolute inset-0 z-30 bg-[#0A0C12]"
          />
        )}
        <ProjectCardContent project={project} triggerBtnRef={triggerBtnRef} onOpen={handleOpen} />
      </motion.article>
    </div>
  );
}

/**
 * Mounted ONLY on desktop when reduced motion is off,
 * guaranteeing `deckRef` is always hydrated before `useScroll` runs.
 */
function StickyWorksDeck({
  onSelect,
}: {
  onSelect: (project: ProjectItem, triggerEl: HTMLButtonElement | null) => void;
}) {
  const deckRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: deckRef,
    offset: ["start start", "end end"],
  });

  return (
    <div ref={deckRef} className="mt-12 space-y-6 pb-8 md:mt-16 md:space-y-10 md:pb-16">
      {PROJECTS.map((project, index) => (
        <StickyCardItem
          key={project.id}
          project={project}
          index={index}
          total={PROJECTS.length}
          deckProgress={scrollYProgress}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function StaticCardItem({
  project,
  onSelect,
}: {
  project: ProjectItem;
  onSelect: (project: ProjectItem, triggerEl: HTMLButtonElement | null) => void;
}) {
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const handleOpen = () => onSelect(project, triggerBtnRef.current);

  return (
    <article
      onClick={handleOpen}
      className="group relative mx-auto flex w-full max-w-5xl cursor-pointer flex-col overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F3F4F7] shadow-[0_20px_56px_-28px_rgba(10,12,18,0.22),0_1px_2px_rgba(10,12,18,0.04)] transition-colors duration-300 hover:border-black/[0.16] md:min-h-[430px] md:flex-row"
    >
      <ProjectCardContent project={project} triggerBtnRef={triggerBtnRef} onOpen={handleOpen} />
    </article>
  );
}

interface CaseStudyDrawerProps {
  project: ProjectItem;
  onSelectProject: (next: ProjectItem) => void;
  onClose: (restoreFocus?: boolean) => void;
  reducedMotion: boolean;
}

function CaseStudyDrawer({
  project,
  onSelectProject,
  onClose,
  reducedMotion,
}: CaseStudyDrawerProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);

  // Lock body scroll, pause Lenis & focus close button on mount
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pauseSmoothScroll();
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose(true);
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !dialogRef.current.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      resumeSmoothScroll();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Reset right showcase scroll to top when switching projects inside drawer
  useEffect(() => {
    rightPaneRef.current?.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }, [project.id, reducedMotion]);

  const handleDiscussClick = () => {
    onClose(false);
    window.setTimeout(() => {
      resumeSmoothScroll();
      scrollToTarget("#contact", { immediate: reducedMotion });
    }, 80);
  };

  const metadataRows = [
    { label: "ORG", value: project.org },
    { label: "ROLE", value: project.role },
    { label: "DOMAIN", value: project.domain },
    { label: "IMPACT", value: project.impact },
    { label: "ARCHITECTURE", value: project.architecture },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0.08 : 0.22 }}
      className="fixed inset-0 z-[70] bg-[#08090D]/95 backdrop-blur-md"
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        data-lenis-prevent
        initial={reducedMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 12 }}
        transition={{ duration: 0.28, ease: EASE }}
        className="flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-[#08090D] text-white lg:flex-row lg:overflow-hidden"
      >
        {/* Left Sticky Sidebar */}
        <aside
          data-lenis-prevent
          className="flex w-full shrink-0 flex-col justify-between overscroll-contain border-b border-white/10 bg-[#08090D] p-6 sm:p-8 lg:h-full lg:w-[375px] lg:overflow-y-auto lg:border-b-0 lg:border-r xl:w-[410px]"
        >
          <div>
            {/* Close bar */}
            <div className="mb-5 flex items-center justify-between lg:mb-6">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--signal-cyan,#4fd1e8)]">
                CASE STUDY // ({project.index})
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => onClose(true)}
                aria-label="Close case study drawer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-white/16 bg-white/[0.06] px-3.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/85 transition-colors hover:border-white/35 hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
              >
                <span>Close</span>
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3
              id="case-study-title"
              className="font-sans text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl"
            >
              {project.title}
            </h3>
            <p className="mt-1.5 text-sm text-white/55">{project.subtitle}</p>

            {/* Crisp Mono Metadata Table */}
            <dl className="mt-6 space-y-2.5 border-y border-white/10 py-5 font-mono text-[10px] uppercase tracking-[0.14em]">
              {metadataRows.map((row) => (
                <div key={row.label} className="grid grid-cols-[108px_1fr] items-baseline gap-3">
                  <dt className="text-white/40">{row.label}</dt>
                  <dd className="text-right text-white/90">{row.value}</dd>
                </div>
              ))}
            </dl>

            {/* Full Factual Case Study Narrative */}
            <div className="mt-6 space-y-4 text-sm leading-7 text-white/74">
              {project.paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {/* MORE PROJECTS Quick-Switcher */}
          <div className="mt-8 border-t border-white/10 pt-5">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">
              MORE PROJECTS ({PROJECTS.length})
            </p>
            <div className="grid grid-cols-1 gap-1">
              {PROJECTS.map((item) => {
                const isCurrent = item.id === project.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectProject(item)}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`flex min-h-[38px] items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)] ${
                      isCurrent
                        ? "border border-white/16 bg-white/10 font-semibold text-white"
                        : "border border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className="font-mono text-[10px] text-white/40">{item.index}</span>
                      <span className="truncate">{item.title}</span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Scrollable Visual Showcase */}
        <div
          ref={rightPaneRef}
          data-lenis-prevent
          className="relative flex-1 overscroll-contain bg-[#0B0D13] lg:h-full lg:overflow-y-auto"
        >
          <div className="mx-auto max-w-4xl space-y-8 p-6 pb-28 sm:p-8 md:p-10 lg:pb-32">
            {/* Expanded High-Detail ProjectVisual Stage */}
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#06070B] shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/55">
                  SYSTEM TELEMETRY STAGE · {project.domain}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--signal-cyan,#4fd1e8)]">
                  INTERACTIVE SCHEMATIC
                </span>
              </div>
              <div className="min-h-[300px] sm:min-h-[380px] md:min-h-[420px]">
                <ProjectVisual
                  type={project.visual}
                  mode="detail"
                  className="h-full min-h-[300px] w-full sm:min-h-[380px] md:min-h-[420px]"
                />
              </div>
            </div>

            {/* 3 Factual Metric Callout Tiles */}
            <div>
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                VERIFIED ENGINEERING OUTCOMES
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {project.metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-5"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/48">
                      {metric.label}
                    </p>
                    <p className="mt-2.5 font-sans text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl">
                      {metric.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 4-Step System Architecture Pipeline Diagram */}
            <div className="rounded-2xl border border-white/10 bg-[#08090F] p-6">
              <div className="mb-5 flex items-center justify-between">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/48">
                  SYSTEM ARCHITECTURE PIPELINE
                </p>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--signal-amber,#e8b04f)]">
                  01 → 04 FLOW
                </span>
              </div>

              <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {project.pipelineSteps.map((step, idx) => (
                  <li
                    key={`${project.id}-step-${idx}`}
                    className="relative flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.025] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-medium text-[var(--signal-cyan,#4fd1e8)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {idx < project.pipelineSteps.length - 1 && (
                        <span aria-hidden="true" className="font-mono text-xs text-white/30">
                          →
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-white/85">{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Full Stack Tags */}
            <div>
              <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
                TECHNOLOGY STACK
              </p>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-white/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Floating Bottom Pill CTA */}
          <div className="pointer-events-none sticky bottom-5 z-20 flex justify-center px-4 pb-2">
            <button
              type="button"
              onClick={handleDiscussClick}
              className="pointer-events-auto inline-flex min-h-[48px] items-center gap-3 rounded-full border border-white/18 bg-[#121520]/95 py-1.5 pl-5 pr-2 text-sm font-medium text-white shadow-[0_18px_48px_rgba(0,0,0,0.75)] backdrop-blur-xl transition-all hover:border-white/35 hover:bg-[#191D2C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
            >
              <span>Discuss a similar system</span>
              <span className="h-8 w-8 overflow-hidden rounded-full border border-white/20 bg-white/10">
                <img src={portrait} alt="" className="h-full w-full object-cover object-top" />
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Works() {
  const prefersReducedMotion = useReducedMotion();
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const handleSelect = (project: ProjectItem, triggerEl: HTMLButtonElement | null) => {
    lastTriggerRef.current = triggerEl;
    setSelected(project);
  };

  const handleClose = (restoreFocus = true) => {
    setSelected(null);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        lastTriggerRef.current?.focus();
      });
    }
  };

  const useStickyDeck = isDesktop && !prefersReducedMotion;

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        id="work"
        data-surface="light"
        className="relative bg-[#FAFAFB] px-5 py-20 text-[#0D0F14] sm:px-8 md:px-12 md:py-28"
      >
        <div className="mx-auto max-w-7xl">
          {/* Editorial Header */}
          <div className="border-t border-black/10 pt-6">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
              <div className="md:col-span-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#525866]">
                  01 / SELECTED WORKS
                </p>
              </div>
              <div className="overflow-hidden md:col-span-9 md:text-right">
                <motion.h2
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 44 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.85, ease: EASE }}
                  className="font-sans text-[clamp(2.2rem,6vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-[#0A0C10]"
                >
                  Systems engineered to
                  <br className="hidden sm:inline" /> sense, reason, and{" "}
                  <span className="font-display font-normal italic">endure.</span>
                </motion.h2>
              </div>
            </div>
          </div>

          {/* Circular Spinning Seal + Counter */}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-6 md:mt-14">
            <CircularSpinningSeal
              reducedMotion={prefersReducedMotion}
              scrollCoupled={useStickyDeck}
              sectionRef={sectionRef}
            />
            <div className="max-w-xs text-left md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B7280]">
                07 FIELD &amp; PRODUCTION SYSTEMS
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                Select any system card to inspect the full hardware-to-AI case study, metrics, and
                signal pipeline.
              </p>
            </div>
          </div>

          {/* Sticky Stacking Case Study Card Deck */}
          {useStickyDeck ? (
            <StickyWorksDeck onSelect={handleSelect} />
          ) : (
            <div className="mt-12 space-y-6 pb-8 md:mt-16 md:space-y-10 md:pb-16">
              {PROJECTS.map((project) => (
                <StaticCardItem key={project.id} project={project} onSelect={handleSelect} />
              ))}
            </div>
          )}
        </div>

        {/* Dark Split-Screen Case Study Drawer */}
        <AnimatePresence>
          {selected && (
            <CaseStudyDrawer
              project={selected}
              onSelectProject={(next) => setSelected(next)}
              onClose={handleClose}
              reducedMotion={prefersReducedMotion}
            />
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}
