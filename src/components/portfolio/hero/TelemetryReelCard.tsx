import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Radio } from "lucide-react";
import { PROJECTS } from "@/data/portfolio";
import { ProjectVisual } from "../ProjectVisuals";
import { REEL_SYSTEMS } from "./reelSystems";

const EASE = [0.22, 1, 0.36, 1] as const;

export function TelemetryReelCard({ onExplore }: { onExplore: () => void }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = REEL_SYSTEMS[activeIdx];
  const matchedProject = PROJECTS.find((p) => p.visual === current.visual);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4">
      <div className="w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0B0D14]/88 shadow-[0_32px_90px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
        {/* Top telemetry status bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--signal-cyan,#4fd1e8)] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--signal-cyan,#4fd1e8)]" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/80 sm:text-[11px]">
              07 DEPLOYED &amp; FIELD SYSTEMS · LORA / DEEPSTREAM / CAN / GRAPHRAG
            </span>
          </div>
          <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/45 sm:inline-flex">
            <Radio className="h-3 w-3 text-[var(--signal-amber,#e8b04f)]" />
            TELEMETRY REEL
          </span>
        </div>

        {/* Interactive schematic switcher tabs */}
        <div
          role="tablist"
          aria-label="Edge system telemetry previews"
          className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-white/[0.02] p-2 sm:grid-cols-4 sm:px-4"
        >
          {REEL_SYSTEMS.map((sys, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-2.5 py-2 font-mono text-[10px] uppercase tracking-[0.14em] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)] ${
                  active
                    ? "border border-white/20 bg-white/10 text-white"
                    : "border border-transparent text-white/55 hover:bg-white/[0.04] hover:text-white/85"
                }`}
              >
                <span className="text-[var(--signal-cyan,#4fd1e8)]">{sys.code}</span>
                <span className="truncate">{sys.label}</span>
              </button>
            );
          })}
        </div>

        {/* Visual viewport */}
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="relative h-56 overflow-hidden border-b border-white/10 bg-[#06070B] md:col-span-7 md:h-64 md:border-b-0 md:border-r">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="h-full w-full"
              >
                <ProjectVisual type={current.visual} mode="card" className="h-full w-full" />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--signal-cyan,#4fd1e8)]">
                SYSTEM // {current.code}
              </p>
              <h2 className="mt-2 font-sans text-xl font-semibold tracking-[-0.03em] text-white sm:text-2xl">
                {matchedProject?.title ?? current.label}
              </h2>
              <p className="mt-1 text-xs text-white/55">{matchedProject?.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                {matchedProject?.lead ?? current.metric}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--signal-amber,#e8b04f)]">
                {matchedProject?.impact ?? current.metric}
              </span>
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-md px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/85 underline underline-offset-4 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
              >
                All 07 <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Showreel-style CTA Pill */}
      <button
        type="button"
        onClick={onExplore}
        className="group inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/18 bg-[#0E1018]/90 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.18em] text-white/90 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-white/35 hover:bg-white/12 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-cyan,#4fd1e8)]" />
        <span>Explore Selected Works</span>
        <ArrowDown className="h-3.5 w-3.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5" />
      </button>
    </div>
  );
}
