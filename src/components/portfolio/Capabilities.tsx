import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CAPABILITY_PILLARS } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { CapabilityRotor } from "./three/CapabilityRotor";

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

function formatPillarIndex(index: string): string {
  const trimmed = index.trim();
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
    return trimmed;
  }
  return `(${trimmed})`;
}

function formatTargetHref(targetId: string): string {
  const trimmed = targetId.trim();
  if (!trimmed) return "#work";
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

export function Capabilities() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="capabilities"
      data-surface="dark"
      aria-labelledby="capabilities-heading"
      className="relative bg-[#07080D] px-6 py-24 text-[#F5F7FA] sm:py-28 md:px-12 md:py-36"
    >
      {/* Subtle architectural telemetry sheen */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 left-1/4 h-[420px] w-[520px] rounded-full opacity-20 blur-[120px]"
          style={{
            background: "radial-gradient(circle, oklch(0.74 0.14 210 / 0.45) 0%, transparent 70%)",
          }}
        />
        <div
          className="absolute right-1/6 bottom-0 h-[360px] w-[460px] rounded-full opacity-15 blur-[120px]"
          style={{
            background: "radial-gradient(circle, oklch(0.78 0.14 75 / 0.4) 0%, transparent 70%)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Top hairline rule + micro-index */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="inline-flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[oklch(0.74_0.14_210)] shadow-[0_0_10px_oklch(0.74_0.14_210)]"
            />
            <span>03 / ENGINEERING CAPABILITIES</span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/35">
            FIELD HARDWARE · EDGE INTELLIGENCE
          </span>
        </div>

        {/* Monumental editorial headline */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.8, ease: EASE_EDITORIAL }}
          className="mx-auto mt-14 max-w-5xl text-center md:mt-20"
        >
          <h2
            id="capabilities-heading"
            className="font-sans text-4xl font-semibold leading-[1.04] tracking-[-0.045em] text-white sm:text-5xl md:text-6xl lg:text-[4.5rem]"
          >
            From raw field sensors to{" "}
            <span className="font-display italic font-normal text-gradient">autonomous</span> edge
            intelligence.
          </h2>
        </motion.div>

        {/* 2 Architectural Dark Glass Cards */}
        <div className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-6 md:mt-20 lg:grid-cols-2 lg:gap-7">
          {CAPABILITY_PILLARS.map((pillar, idx) => {
            const isIot = pillar.rotorVariant === "iot";
            const accentDot = isIot ? "bg-[oklch(0.78_0.14_75)]" : "bg-[oklch(0.74_0.14_210)]";
            const accentGlow = isIot
              ? "radial-gradient(360px circle at 85% 42%, oklch(0.78 0.14 75 / 0.14), transparent 70%)"
              : "radial-gradient(360px circle at 85% 42%, oklch(0.74 0.14 210 / 0.14), transparent 70%)";
            const hoverBorder = isIot
              ? "hover:border-[oklch(0.78_0.14_75_/_0.38)]"
              : "hover:border-[oklch(0.74_0.14_210_/_0.38)]";

            return (
              <motion.article
                key={pillar.index}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.75,
                  delay: prefersReducedMotion ? 0 : idx * 0.1,
                  ease: EASE_EDITORIAL,
                }}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-b from-white/[0.045] via-[#0C0E16]/90 to-[#090B12]/95 p-7 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)] transition-all duration-300 sm:p-9 ${hoverBorder}`}
              >
                {/* Specular top inner hairline */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                />
                {/* Hover ambient glow behind rotor */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-50 transition-opacity duration-500 group-hover:opacity-100"
                  style={{ background: accentGlow }}
                />

                <div className="relative z-10">
                  {/* Top row: Title + (01)/(02) + micro-description */}
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-sans text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl">
                        {pillar.title}
                      </h3>
                      <p className="mt-2.5 max-w-[32ch] font-mono text-[11px] uppercase leading-relaxed tracking-[0.12em] text-white/48">
                        {pillar.eyebrow}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs tracking-[0.14em] text-white/40">
                      {formatPillarIndex(pillar.index)}
                    </span>
                  </div>

                  {/* Middle row: Tagline + CTA on left, 3D Spinning Rotor on right */}
                  <div className="mt-10 flex flex-col justify-between gap-8 sm:mt-12 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1 space-y-4">
                      <p className="font-sans text-2xl font-semibold tracking-[-0.03em] text-white sm:text-[1.75rem]">
                        {isIot ? "Hardware → Telemetry" : "Signals → Reasoning"}
                      </p>
                      <p className="max-w-[34ch] text-sm leading-relaxed text-white/65">
                        {pillar.tagline}
                      </p>
                      <div className="pt-0.5">
                        <a
                          href={formatTargetHref(pillar.targetId)}
                          className="group/cta inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-white/90 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[oklch(0.74_0.14_210)] focus-visible:ring-offset-4 focus-visible:ring-offset-[#0C0E16]"
                        >
                          <span className="border-b border-white/35 pb-0.5 transition-colors group-hover/cta:border-white">
                            {pillar.ctaLabel}
                          </span>
                          <ArrowUpRight
                            size={15}
                            aria-hidden="true"
                            className="transition-transform duration-300 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                          />
                        </a>
                      </div>
                    </div>

                    <div
                      className="flex shrink-0 items-center justify-center self-end sm:self-center"
                      aria-hidden="true"
                    >
                      <CapabilityRotor variant={pillar.rotorVariant} size={140} />
                    </div>
                  </div>
                </div>

                {/* Bottom row: Divider + 4 technical spec bullets */}
                <div className="relative z-10 mt-9 border-t border-white/[0.08] pt-7">
                  <ul className="space-y-3">
                    {pillar.bullets.map((bullet, bulletIdx) => (
                      <li
                        key={bulletIdx}
                        className="flex items-start gap-3 text-sm leading-relaxed text-white/75"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${accentDot}`}
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
