import { AnimatePresence, MotionConfig, animate, motion, useMotionValue } from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Cpu, Layers, RotateCcw } from "lucide-react";
import portrait from "@/assets/praja-cutout.webp";
import unitedTractorsLogo from "@/assets/logo-united-tractors.webp";
import jasaMargaLogo from "@/assets/logo-jasa-marga-clean.webp";
import { TRACK_RECORD_TABS, type TrackRecordTab } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { scrollToTarget } from "@/lib/smooth-scroll";
import { MarqueeRow, ROW_ONE, ROW_TWO } from "./LogoMarquee";

const EASE = [0.22, 1, 0.36, 1] as const;

const LIGHT_MARQUEE_VARS: CSSProperties = {
  "--ink": "#0D0F14",
  "--ink-muted": "#4B5563",
  "--border": "rgba(13, 15, 20, 0.08)",
  "--secondary": "#F5F6F9",
  "--background": "#FFFFFF",
} as CSSProperties;

interface PhysicsBadgeProps {
  name: string;
  image: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  type: "squircle" | "pill";
  initialAlign: "left" | "right";
  initialRotate: number;
  resetToken: number;
  reducedMotion: boolean;
}

/**
 * Anchored with CSS `bottom-9 left-2.5` / `bottom-9 right-2.5` so `(x=0, y=0)`
 * is ALWAYS the exact resting floor corner across SSR, tab remounts, and resizes.
 */
function PhysicsCompanyBadge({
  name,
  image,
  containerRef,
  type,
  initialAlign,
  initialRotate,
  resetToken,
  reducedMotion,
}: PhysicsBadgeProps) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useMotionValue(initialRotate);
  const [zIndex, setZIndex] = useState(25);

  useEffect(() => {
    if (resetToken === 0) return;
    if (reducedMotion) {
      x.set(0);
      y.set(0);
      rotate.set(initialRotate);
      return;
    }
    animate(x, 0, { type: "spring", stiffness: 120, damping: 18 });
    animate(y, 0, { type: "spring", stiffness: 100, damping: 16 });
    animate(rotate, initialRotate, { type: "spring", stiffness: 120, damping: 16 });
  }, [initialRotate, reducedMotion, resetToken, rotate, x, y]);

  const handleDragStart = () => {
    setZIndex(40);
  };

  const handleDrag = (_: unknown, info: { velocity: { x: number; y: number } }) => {
    if (reducedMotion) return;
    const tilt = Math.max(-14, Math.min(14, info.velocity.x * 0.03));
    rotate.set(tilt);
  };

  const handleDragEnd = (_: unknown, info: { velocity: { x: number; y: number } }) => {
    setZIndex(25);
    if (!containerRef.current || !badgeRef.current) return;

    const cRect = containerRef.current.getBoundingClientRect();
    const bRect = badgeRef.current.getBoundingClientRect();
    const bWidth = bRect.width || (type === "squircle" ? 44 : 88);
    const padX = 10;
    const travelRange = Math.max(0, cRect.width - bWidth - padX * 2);

    const minOffsetX = initialAlign === "left" ? 0 : -travelRange;
    const maxOffsetX = initialAlign === "left" ? travelRange : 0;
    const targetX = Math.max(minOffsetX, Math.min(maxOffsetX, x.get() + info.velocity.x * 0.16));
    const landingRotate = Math.max(
      -9,
      Math.min(9, info.velocity.x * 0.02 + (Math.random() * 6 - 3)),
    );

    if (reducedMotion) {
      x.set(targetX);
      y.set(0);
      rotate.set(initialRotate);
      return;
    }

    // Drop smoothly back to floor (y = 0 relative to CSS bottom-9 anchor)
    animate(y, 0, {
      type: "spring",
      stiffness: 78,
      damping: 15,
      mass: 1.25,
      velocity: Math.max(0, info.velocity.y * 0.35),
    });
    animate(x, targetX, {
      type: "spring",
      stiffness: 75,
      damping: 18,
      velocity: info.velocity.x * 0.55,
    });
    animate(rotate, landingRotate, {
      type: "spring",
      stiffness: 80,
      damping: 16,
    });
  };

  const anchorPositionClass = initialAlign === "left" ? "bottom-9 left-2.5" : "bottom-9 right-2.5";

  return (
    <motion.div
      ref={badgeRef}
      drag={!reducedMotion}
      dragConstraints={containerRef}
      dragElastic={0.12}
      dragMomentum={false}
      style={{ x, y, rotate, zIndex }}
      whileDrag={{ scale: 1.08 }}
      whileHover={reducedMotion ? undefined : { scale: 1.05 }}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      role="img"
      aria-label={`${name} badge${reducedMotion ? "" : " (draggable)"}`}
      title={reducedMotion ? name : `Drag ${name} badge`}
      className={`absolute ${anchorPositionClass} select-none touch-none ${
        reducedMotion ? "" : "cursor-grab active:cursor-grabbing"
      } ${
        type === "squircle"
          ? "h-10 w-10 overflow-hidden rounded-xl border border-black/10 bg-white shadow-md sm:h-11 sm:w-11"
          : "flex h-7 items-center justify-center rounded-lg border border-black/10 bg-white px-2.5 py-1 shadow-md sm:h-8"
      }`}
    >
      {type === "squircle" ? (
        <img
          fetchPriority="low"
          src={image}
          alt={`${name} logo`}
          draggable={false}
          className="pointer-events-none h-full w-full object-cover"
        />
      ) : (
        <img
          fetchPriority="low"
          src={image}
          alt={`${name} logo`}
          draggable={false}
          className="pointer-events-none h-4 w-auto object-contain"
        />
      )}
    </motion.div>
  );
}

function InlinePortraitFrame({ reducedMotion }: { reducedMotion: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [resetToken, setResetToken] = useState(0);

  return (
    <div
      ref={frameRef}
      className="relative mb-5 h-56 w-56 shrink-0 overflow-hidden rounded-2xl border border-black/10 bg-[#ECEEF3] shadow-[0_14px_34px_-18px_rgba(10,12,18,0.22)] sm:h-60 sm:w-60 md:float-left md:mb-3 md:mr-8 md:h-[228px] md:w-[228px]"
    >
      {/* Subtle technical grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(13,15,20,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(13,15,20,0.06) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Portrait */}
      <img
        src={portrait}
        alt="Portrait of Muhamad Praja Dewanata, Industrial AIoT Engineer"
        loading="lazy"
        className="relative z-10 h-full w-full object-contain object-bottom grayscale transition-[filter] duration-500 hover:grayscale-0"
      />

      {/* Draggable Gravity Company Badges */}
      <PhysicsCompanyBadge
        name="United Tractors"
        image={unitedTractorsLogo}
        containerRef={frameRef}
        type="squircle"
        initialAlign="left"
        initialRotate={-5}
        resetToken={resetToken}
        reducedMotion={reducedMotion}
      />

      <PhysicsCompanyBadge
        name="Jasa Marga"
        image={jasaMargaLogo}
        containerRef={frameRef}
        type="pill"
        initialAlign="right"
        initialRotate={4}
        resetToken={resetToken}
        reducedMotion={reducedMotion}
      />

      {/* Accessible Reset Badges button */}
      {!reducedMotion && (
        <button
          type="button"
          onClick={() => setResetToken((n) => n + 1)}
          aria-label="Reset company badge positions"
          title="Reset badges"
          className="absolute right-2 top-2 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/90 text-[#374151] shadow-sm backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0D0F14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Compact status footer */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between border-t border-black/[0.08] bg-white/85 px-3 py-1.5 backdrop-blur-sm">
        <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#4B5563]">
          WEST JAVA · ID
        </span>
        <span className="flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#4B5563]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0EA5C6]" />
          LIVE
        </span>
      </div>
    </div>
  );
}

function renderTabVisual(tab: TrackRecordTab, isActive: boolean) {
  if (tab.id === "jasa-marga") {
    return (
      <div className="flex items-center justify-center gap-2.5">
        <img
          fetchPriority="low"
          src={jasaMargaLogo}
          alt=""
          aria-hidden="true"
          className={`h-5 w-auto object-contain transition-opacity sm:h-6 ${
            isActive ? "opacity-100" : "opacity-70"
          }`}
        />
        <span className="sr-only">{tab.label}</span>
      </div>
    );
  }

  if (tab.id === "united-tractors") {
    return (
      <div className="flex items-center justify-center gap-2">
        <img
          fetchPriority="low"
          src={unitedTractorsLogo}
          alt=""
          aria-hidden="true"
          className={`h-6 w-6 rounded-md object-cover transition-opacity ${
            isActive ? "opacity-100" : "opacity-75"
          }`}
        />
        <span className="text-xs font-semibold tracking-tight sm:text-sm">{tab.label}</span>
      </div>
    );
  }

  if (tab.id === "tech-stack") {
    return (
      <div className="flex items-center justify-center gap-2">
        <Layers className="h-4 w-4 shrink-0 text-[#0EA5C6]" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-tight sm:text-sm">{tab.label}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2">
      <Cpu className="h-4 w-4 shrink-0 text-[#0D0F14]" aria-hidden="true" />
      <span className="text-xs font-semibold tracking-tight sm:text-sm">{tab.label}</span>
    </div>
  );
}

/** Full-width 23-tech marquee strip, shown on the Overview tab only. */
function TechnologyIndex() {
  return (
    <div
      style={LIGHT_MARQUEE_VARS}
      className="mt-14 overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_12px_36px_-24px_rgba(10,12,18,0.16)]"
    >
      <div className="flex items-center justify-between border-b border-black/[0.07] px-5 py-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#525866]">
          TECHNOLOGY INDEX · 23 CORE TOOLS
        </span>
        <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7280] sm:inline">
          EMBEDDED · VISION · EDGE LLM · GRAPHRAG
        </span>
      </div>

      <div className="relative space-y-0.5 py-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-24"
        />
        <MarqueeRow items={ROW_ONE} />
        <MarqueeRow items={ROW_TWO} reverse />
      </div>
    </div>
  );
}

export function About() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeTab = TRACK_RECORD_TABS[activeIndex] ?? TRACK_RECORD_TABS[0];
  const totalTabs = TRACK_RECORD_TABS.length;

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + totalTabs) % totalTabs);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % totalTabs);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      const next = (idx + 1) % totalTabs;
      setActiveIndex(next);
      tabRefs.current[next]?.focus();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      const prev = (idx - 1 + totalTabs) % totalTabs;
      setActiveIndex(prev);
      tabRefs.current[prev]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      tabRefs.current[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(totalTabs - 1);
      tabRefs.current[totalTabs - 1]?.focus();
    }
  };

  const scrollToExperience = () => {
    scrollToTarget("#experience", { immediate: prefersReducedMotion });
  };

  const allTechItems = [...ROW_ONE, ...ROW_TWO];

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="about"
        data-surface="light"
        className="relative bg-[#FAFAFB] px-5 py-20 text-[#0D0F14] sm:px-8 md:px-12 md:py-28"
      >
        <div className="mx-auto max-w-7xl">
          {/* Top Hairline Bar + Step Controls */}
          <div className="flex items-center justify-between border-t border-black/10 pt-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#525866]">
              02 / PROFILE &amp; TRACK RECORD
            </p>

            <div className="flex items-center gap-2 font-mono text-[11px] text-[#525866]">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous profile tab"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[#0D0F14] transition-colors hover:border-black/25 hover:bg-[#F3F4F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[2.6rem] text-center tabular-nums">
                {activeIndex + 1}/{totalTabs}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next profile tab"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-[#0D0F14] transition-colors hover:border-black/25 hover:bg-[#F3F4F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 4-Tab Horizontal Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Profile and track record sections"
            className="mt-7 grid grid-cols-2 gap-2.5 md:grid-cols-4"
          >
            {TRACK_RECORD_TABS.map((tab, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`about-tab-${tab.id}`}
                  aria-selected={isActive}
                  aria-controls={`about-panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`relative flex min-h-[60px] flex-col items-center justify-center overflow-hidden rounded-xl border px-3 py-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6] ${
                    isActive
                      ? "border-black/14 bg-white text-[#0D0F14] shadow-[0_8px_24px_-16px_rgba(10,12,18,0.2)]"
                      : "border-black/[0.06] bg-[#F1F2F6] text-[#525866] hover:bg-[#E9EBF1] hover:text-[#0D0F14]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="about-active-tab-line"
                      transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      className="absolute inset-x-0 top-0 h-[2.5px] bg-[#0D0F14]"
                    />
                  )}
                  {renderTabVisual(tab, isActive)}
                  <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B7280]">
                    {tab.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          <div
            role="tabpanel"
            id={`about-panel-${activeTab.id}`}
            aria-labelledby={`about-tab-${activeTab.id}`}
            className="mt-12 md:mt-14"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                {activeTab.id === "tech-stack" ? (
                  /* Tech Stack Expanded Matrix + Editorial Headline */
                  <div className="space-y-8">
                    <div className="max-w-4xl">
                      <h2 className="font-sans text-[clamp(1.75rem,4vw,3.35rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-[#0A0C10]">
                        {activeTab.headline}
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                      {allTechItems.map((tech) => (
                        <div
                          key={tech.name}
                          className="flex items-center gap-2.5 rounded-xl border border-black/[0.08] bg-white px-3.5 py-3 shadow-[0_2px_10px_-6px_rgba(10,12,18,0.12)]"
                        >
                          <img
                            fetchPriority="low"
                            src={tech.logo}
                            alt=""
                            aria-hidden="true"
                            className="h-5 w-5 shrink-0 object-contain"
                          />
                          <span className="truncate font-mono text-[11px] font-medium text-[#1F2937]">
                            {tech.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* Inline Portrait + Monumental Editorial Quote Layout */
                  <div className="flow-root">
                    <InlinePortraitFrame reducedMotion={prefersReducedMotion} />
                    <h2 className="font-sans text-[clamp(1.75rem,4.1vw,3.45rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-[#0A0C10]">
                      {activeTab.headline}
                    </h2>
                  </div>
                )}

                {/* Crisp 3-Column Metadata Footer */}
                <div className="mt-10 grid grid-cols-1 gap-6 border-t border-black/10 pt-7 md:mt-12 md:grid-cols-12 md:items-start">
                  {/* Left: Identity / Role */}
                  <div className="md:col-span-3">
                    <p className="font-sans text-sm font-semibold text-[#0D0F14]">
                      {activeTab.roleLine}
                    </p>
                    <p className="mt-0.5 text-sm text-[#525866]">{activeTab.orgLine}</p>
                  </div>

                  {/* Middle: Engineering Bio & Highlights */}
                  <div className="md:col-span-6">
                    <p className="text-sm leading-7 text-[#374151] sm:text-[15px]">
                      {activeTab.subtext}
                    </p>
                    <ul className="mt-4 space-y-2 border-l border-black/10 pl-4">
                      {activeTab.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4B5563] sm:text-[13px]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0EA5C6]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Right: Location / Period + Experience Link */}
                  <div className="flex flex-row items-center justify-between gap-2 md:col-span-3 md:flex-col md:items-end md:text-right">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#525866]">
                      {activeTab.periodOrTag}
                    </span>
                    <button
                      type="button"
                      onClick={scrollToExperience}
                      className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#0D0F14] underline decoration-black/35 underline-offset-4 transition-colors hover:decoration-black focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5C6]"
                    >
                      <span>View Experience</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {activeTab.id === "overview" && <TechnologyIndex />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
