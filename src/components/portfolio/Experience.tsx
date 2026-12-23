import { AnimatePresence, motion } from "framer-motion";
import { Award, ChevronLeft, ChevronRight, GraduationCap, Layers, List, Plus } from "lucide-react";
import { useId, useState, type KeyboardEvent, type MouseEvent } from "react";
import { EDUCATION_CREDENTIAL, EXPERIENCE_ITEMS, FAQ_ITEMS } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { TelemetryVortexCanvas } from "./three/TelemetryVortexCanvas";

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

type ViewMode = "deck" | "timeline";

function formatRoleIndex(index: string): string {
  const trimmed = index.trim();
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
    return trimmed;
  }
  return `(${trimmed})`;
}

export function Experience() {
  const prefersReducedMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<ViewMode>("deck");
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const faqBaseId = useId();

  const totalRoles = EXPERIENCE_ITEMS.length;
  const activeItem = EXPERIENCE_ITEMS[activeIndex] ?? EXPERIENCE_ITEMS[0];

  const goToIndex = (nextIndex: number, dir: 1 | -1) => {
    if (totalRoles === 0) return;
    const wrapped = (nextIndex + totalRoles) % totalRoles;
    setDirection(dir);
    setActiveIndex(wrapped);
  };

  const handleNext = () => goToIndex(activeIndex + 1, 1);
  const handlePrev = () => goToIndex(activeIndex - 1, -1);

  const handleDeckKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    }
  };

  const handleCardAdvance = (event: MouseEvent<HTMLDivElement>) => {
    const selection = typeof window !== "undefined" ? window.getSelection()?.toString() : "";
    if (selection) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a")) return;
    handleNext();
  };

  const progressPercent = totalRoles > 0 ? ((activeIndex + 1) / totalRoles) * 100 : 100;

  return (
    <section
      id="experience"
      data-surface="dark"
      aria-labelledby="experience-heading"
      className="relative bg-[#07080D] text-[#F5F7FA]"
    >
      {/* Sticky full-bleed 3D particle vortex canvas backing both Experience and Technical FAQ */}
      <div
        aria-hidden="true"
        className="pointer-events-none sticky top-0 z-0 h-[100svh] w-full overflow-hidden"
      >
        <TelemetryVortexCanvas variant="ambient" className="h-full w-full opacity-70" />
        {/* Soft top & bottom obsidian blending vignettes */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#07080D] via-[#07080D]/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#07080D] via-[#07080D]/65 to-transparent" />
      </div>

      {/* Foreground Experience + FAQ content floating over the live vortex */}
      <div
        style={{ contain: "layout style" }}
        className="relative z-10 -mt-[100svh] px-6 py-24 [transform:translateZ(0)] sm:py-28 md:px-12 md:py-36"
      >
        <div className="mx-auto max-w-7xl">
          {/* PART A — Career Trajectory (04 / EXPERIENCE) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[oklch(0.74_0.14_210)] shadow-[0_0_10px_oklch(0.74_0.14_210)]"
              />
              <span>04 / EXPERIENCE</span>
            </div>

            {/* View mode toggle pill */}
            <div
              role="group"
              aria-label="Experience display mode"
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#0B0D14]/80 p-1 backdrop-blur-md"
            >
              <button
                type="button"
                aria-pressed={viewMode === "deck"}
                onClick={() => setViewMode("deck")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)] ${
                  viewMode === "deck"
                    ? "bg-white text-[#07080D] font-medium"
                    : "text-white/65 hover:text-white"
                }`}
              >
                <Layers size={13} aria-hidden="true" />
                <span>Deck View</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "timeline"}
                onClick={() => setViewMode("timeline")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)] ${
                  viewMode === "timeline"
                    ? "bg-white text-[#07080D] font-medium"
                    : "text-white/65 hover:text-white"
                }`}
              >
                <List size={13} aria-hidden="true" />
                <span>Full Timeline</span>
              </button>
            </div>
          </div>

          {/* Monumental Experience Headline */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.8, ease: EASE_EDITORIAL }}
            className="mt-12 max-w-4xl md:mt-16"
          >
            <h2
              id="experience-heading"
              className="font-sans text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-white sm:text-5xl md:text-6xl lg:text-[4.5rem]"
            >
              From first sensor to{" "}
              <span className="font-display italic font-normal text-gradient">shipped fleet.</span>
            </h2>
          </motion.div>

          {/* Experience Display Stage */}
          <div className="mt-14 md:mt-20">
            <AnimatePresence mode="wait" initial={false}>
              {viewMode === "deck" && activeItem ? (
                <motion.div
                  key="deck-view"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
                  className="mx-auto max-w-2xl"
                >
                  {/* Stacked deck container with 3D perspective & keyboard arrow navigation */}
                  <div
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Career trajectory cards"
                    tabIndex={0}
                    onKeyDown={handleDeckKeyDown}
                    className="relative pt-6 outline-none [perspective:1200px] focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)] focus-visible:ring-offset-4 focus-visible:ring-offset-[#07080D] rounded-2xl"
                  >
                    {/* Back stacked card layer 2 — subtle spring recoil pulse on index change */}
                    <motion.div
                      key={`deck-back-2-${activeIndex}`}
                      aria-hidden="true"
                      initial={prefersReducedMotion ? false : { y: 6, scale: 0.96, opacity: 0.45 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 280, damping: 24 }}
                      className="pointer-events-none absolute inset-x-8 top-0 h-16 rounded-t-2xl border border-white/[0.06] bg-[#0B0D14]/65 backdrop-blur-sm"
                    />
                    {/* Back stacked card layer 1 — tactile lift pulse on advance */}
                    <motion.div
                      key={`deck-back-1-${activeIndex}`}
                      aria-hidden="true"
                      initial={prefersReducedMotion ? false : { y: 8, scale: 0.97, opacity: 0.6 }}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 24, delay: 0.03 }}
                      className="pointer-events-none absolute inset-x-4 top-3 h-16 rounded-t-2xl border border-white/[0.1] bg-[#0D1018]/82 backdrop-blur-md"
                    />

                    {/* Active foreground dark glass card */}
                    <div
                      onClick={handleCardAdvance}
                      className="relative cursor-pointer overflow-hidden rounded-2xl border border-white/[0.14] bg-[#0B0E16]/90 shadow-[0_36px_96px_-24px_rgba(0,0,0,0.92)] backdrop-blur-xl transition-colors hover:border-white/[0.24]"
                      title="Click to advance to the next role"
                    >
                      <AnimatePresence mode="wait" initial={false} custom={direction}>
                        <motion.div
                          key={`${activeItem.index}-${activeItem.role}`}
                          custom={direction}
                          initial={
                            prefersReducedMotion
                              ? false
                              : {
                                  opacity: 0,
                                  x: direction * 54,
                                  scale: 0.93,
                                  rotateY: direction * -6,
                                }
                          }
                          animate={{ opacity: 1, x: 0, scale: 1, rotateY: 0 }}
                          exit={
                            prefersReducedMotion
                              ? undefined
                              : {
                                  opacity: 0,
                                  x: direction * -54,
                                  scale: 0.93,
                                  rotateY: direction * 6,
                                }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: "spring", stiffness: 260, damping: 26, mass: 0.85 }
                          }
                          className="will-change-transform"
                          aria-live="polite"
                        >
                          {/* Top architectural dark slate header */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-black/45 px-6 py-4 sm:px-8">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs tracking-[0.14em] text-white/45">
                                {formatRoleIndex(activeItem.index)}
                              </span>
                              <span className="rounded-full border border-[oklch(0.74_0.14_210_/_0.3)] bg-[oklch(0.74_0.14_210_/_0.1)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[oklch(0.84_0.12_210)]">
                                {activeItem.focus}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-white/55">
                              <span>{activeItem.year}</span>
                              {activeItem.location && (
                                <>
                                  <span aria-hidden="true" className="text-white/25">
                                    ·
                                  </span>
                                  <span>{activeItem.location}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Main card body */}
                          <div className="px-6 py-7 sm:px-8 sm:py-8">
                            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                              <h3 className="font-sans text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                                {activeItem.role}
                              </h3>
                            </div>
                            <p className="mt-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[oklch(0.78_0.12_210)]">
                              {activeItem.org}
                            </p>

                            <ul className="mt-6 space-y-3.5 text-sm leading-relaxed text-white/78 sm:text-[15px]">
                              {activeItem.bullets.map((bullet, bulletIdx) => (
                                <li key={bulletIdx} className="flex items-start gap-3">
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[oklch(0.74_0.14_210)]"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </motion.div>
                      </AnimatePresence>

                      {/* Bottom edge progress bar */}
                      <div aria-hidden="true" className="h-[2.5px] w-full bg-white/[0.08]">
                        <motion.div
                          className="h-full"
                          style={{
                            background:
                              "linear-gradient(90deg, oklch(0.74 0.14 210), oklch(0.78 0.14 75))",
                          }}
                          animate={{ width: `${progressPercent}%` }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.4, ease: EASE_EDITORIAL }
                          }
                        />
                      </div>
                    </div>
                  </div>

                  {/* Deck controls: quick dots + < 1/4 > */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-0.5">
                      {EXPERIENCE_ITEMS.map((item, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={item.index}
                            type="button"
                            onClick={() => goToIndex(idx, idx >= activeIndex ? 1 : -1)}
                            aria-label={`View role ${idx + 1}: ${item.role} at ${item.org}`}
                            aria-current={isActive ? "true" : undefined}
                            className="group/dot inline-flex min-h-8 min-w-8 items-center justify-center rounded-full px-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07080D]"
                          >
                            <span
                              aria-hidden="true"
                              className={`block h-2 rounded-full transition-all ${
                                isActive
                                  ? "w-7 bg-white"
                                  : "w-2 bg-white/25 group-hover/dot:bg-white/55"
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 hidden font-mono text-[11px] uppercase tracking-[0.14em] text-white/40 sm:inline">
                        Click card or press ← / →
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0B0D14]/80 px-2 py-1 backdrop-blur-md">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous role"
                        className="grid h-8 w-8 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)]"
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                      </button>
                      <span className="min-w-[3.25rem] text-center font-mono text-xs tabular-nums tracking-[0.14em] text-white/80">
                        {activeIndex + 1}/{totalRoles}
                      </span>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next role"
                        className="grid h-8 w-8 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)]"
                      >
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* Full Chronological Timeline View */
                <motion.div
                  key="timeline-view"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
                  className="relative mx-auto max-w-5xl"
                >
                  {/* Vertical telemetry spine */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3 bottom-3 left-[6px] w-px bg-gradient-to-b from-[oklch(0.74_0.14_210_/_0.75)] via-white/20 to-[oklch(0.78_0.14_75_/_0.6)]"
                  />

                  <ol className="space-y-8">
                    {EXPERIENCE_ITEMS.map((item, idx) => (
                      <motion.li
                        key={`${item.index}-${item.role}`}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-40px" }}
                        transition={{
                          duration: 0.55,
                          delay: prefersReducedMotion ? 0 : idx * 0.06,
                          ease: EASE_EDITORIAL,
                        }}
                        className="relative pl-8 sm:pl-10"
                      >
                        {/* Spine node */}
                        <span
                          aria-hidden="true"
                          className="absolute top-6 left-0 h-3.5 w-3.5 rounded-full border border-white/60 bg-[#07080D] shadow-[0_0_14px_oklch(0.74_0.14_210_/_0.75)]"
                        >
                          <span className="absolute inset-1 rounded-full bg-[oklch(0.74_0.14_210)]" />
                        </span>

                        <article className="rounded-2xl border border-white/[0.1] bg-[#0B0E16]/88 p-6 shadow-[0_20px_60px_-28px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-8">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-xs tracking-[0.14em] text-white/45">
                                {formatRoleIndex(item.index)}
                              </span>
                              <span className="font-mono text-xs uppercase tracking-[0.14em] text-white/70">
                                {item.year}
                              </span>
                              {item.location && (
                                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/45">
                                  · {item.location}
                                </span>
                              )}
                            </div>
                            <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[oklch(0.84_0.12_210)]">
                              {item.focus}
                            </span>
                          </div>

                          <div className="mt-5">
                            <h3 className="font-sans text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl">
                              {item.role}
                            </h3>
                            <p className="mt-1 font-mono text-xs uppercase tracking-[0.16em] text-[oklch(0.78_0.12_210)]">
                              {item.org}
                            </p>
                            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-white/75 sm:text-[15px]">
                              {item.bullets.map((bullet, bulletIdx) => (
                                <li key={bulletIdx} className="flex items-start gap-3">
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[oklch(0.74_0.14_210)]"
                                  />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </article>
                      </motion.li>
                    ))}
                  </ol>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* PART A.5 — Academic Foundation, Patent & Research Achievements */}
          <div className="mt-20 md:mt-24">
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
                <GraduationCap
                  size={13}
                  aria-hidden="true"
                  className="text-[oklch(0.74_0.14_210)]"
                />
                <span>EDUCATION, PATENT &amp; PUBLICATIONS</span>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/40">
                {EDUCATION_CREDENTIAL.period} · {EDUCATION_CREDENTIAL.duration}
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Degree & Leadership Summary Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#0B0E16]/88 p-6 backdrop-blur-md sm:p-7 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-[oklch(0.74_0.14_210_/_0.3)] bg-[oklch(0.74_0.14_210_/_0.1)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[oklch(0.84_0.12_210)]">
                      GPA {EDUCATION_CREDENTIAL.gpa}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
                      {EDUCATION_CREDENTIAL.duration}
                    </span>
                  </div>
                  <h3 className="mt-4 font-sans text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl">
                    {EDUCATION_CREDENTIAL.degree}
                  </h3>
                  <p className="mt-1 font-mono text-xs uppercase tracking-[0.15em] text-[oklch(0.78_0.12_210)]">
                    {EDUCATION_CREDENTIAL.institution}
                  </p>
                  <p className="mt-4 text-xs leading-relaxed text-white/65">
                    <span className="font-mono uppercase tracking-[0.12em] text-white/45">
                      Thesis:{" "}
                    </span>
                    &ldquo;{EDUCATION_CREDENTIAL.thesis}&rdquo;
                  </p>
                </div>

                {/* Compact Leadership Highlights */}
                <div className="mt-6 space-y-3 border-t border-white/[0.08] pt-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
                    LEADERSHIP
                  </p>
                  {EDUCATION_CREDENTIAL.leadership.map((lead) => (
                    <div key={lead.role} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold text-white/90">{lead.role}</p>
                        <span className="font-mono text-[10px] text-white/45">{lead.period}</span>
                      </div>
                      <p className="font-mono text-[10px] text-[oklch(0.78_0.14_75)]">{lead.org}</p>
                      <p className="text-xs leading-relaxed text-white/62">{lead.highlight}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Verified Research & Patent Cards */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7">
                {EDUCATION_CREDENTIAL.achievements.map((item) => (
                  <article
                    key={item.title}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.09] bg-[#0B0D14]/84 p-5 backdrop-blur-md transition-colors hover:border-white/[0.18]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Award
                          size={13}
                          aria-hidden="true"
                          className="shrink-0 text-[oklch(0.78_0.14_75)]"
                        />
                        <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[oklch(0.84_0.12_75)]">
                          {item.badge}
                        </span>
                      </div>
                      <h4 className="mt-3 font-sans text-sm font-semibold leading-snug tracking-[-0.015em] text-white/95">
                        {item.title}
                      </h4>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-white/62">{item.summary}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>

          {/* PART B — Technical Q&A Accordion (05 / TECHNICAL FAQ) */}
          <div className="mt-28 md:mt-40">
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[oklch(0.78_0.14_75)] shadow-[0_0_10px_oklch(0.78_0.14_75)]"
                />
                <span>05 / TECHNICAL FAQ</span>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/35">
                ARCHITECTURE · DEPLOYMENT · COLLABORATION
              </span>
            </div>

            <div className="mx-auto mt-12 max-w-xl text-center">
              <h3 className="font-sans text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl">
                Common{" "}
                <span className="font-display italic font-normal text-gradient">engineering</span>{" "}
                questions.
              </h3>
            </div>

            <div className="mx-auto mt-10 max-w-xl space-y-2.5">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                const triggerId = `${faqBaseId}-trigger-${idx}`;
                const panelId = `${faqBaseId}-panel-${idx}`;

                return (
                  <div
                    key={faq.question}
                    className={`overflow-hidden rounded-xl border transition-colors duration-200 backdrop-blur-md ${
                      isOpen
                        ? "border-white/[0.2] bg-[#0D1018]/92"
                        : "border-white/[0.09] bg-[#0B0D14]/82 hover:border-white/[0.18]"
                    }`}
                  >
                    <h4 className="m-0 font-sans text-base font-normal tracking-normal">
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-white/95 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[oklch(0.74_0.14_210)] sm:px-6 sm:py-5 sm:text-[15px]"
                      >
                        <span>{faq.question}</span>
                        <span
                          aria-hidden="true"
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                            isOpen
                              ? "rotate-45 border-white/25 bg-white/10 text-white"
                              : "border-white/10 bg-white/[0.03] text-white/60"
                          }`}
                        >
                          <Plus size={14} strokeWidth={2} />
                        </span>
                      </button>
                    </h4>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 1, height: "auto" }
                              : { opacity: 0, height: 0 }
                          }
                          animate={{ opacity: 1, height: "auto" }}
                          exit={
                            prefersReducedMotion
                              ? { opacity: 0, height: 0 }
                              : { opacity: 0, height: 0 }
                          }
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.3,
                            ease: EASE_EDITORIAL,
                          }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-white/[0.07] px-5 pt-4 pb-5 text-sm leading-relaxed text-white/70 sm:px-6 sm:pb-6">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
