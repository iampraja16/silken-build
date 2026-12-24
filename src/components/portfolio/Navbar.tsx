import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Mail } from "lucide-react";
import { NAV_ITEMS, SOCIAL_LINKS } from "@/data/portfolio";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { scrollToTarget } from "@/lib/smooth-scroll";

type SurfacePolarity = "dark" | "light";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [surface, setSurface] = useState<SurfacePolarity>("dark");
  const [activeId, setActiveId] = useState<string>("home");
  const reduceMotion = useReducedMotion();

  const navContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  // Sync navbar surface polarity & active section against `[data-surface]` sections
  useEffect(() => {
    let surfaceNodes: HTMLElement[] = [];
    let navSections: Array<{ id: string; el: HTMLElement }> = [];
    let lastSurface: SurfacePolarity = "dark";
    let lastActiveId = "home";

    const refreshNodeCache = () => {
      surfaceNodes = Array.from(document.querySelectorAll<HTMLElement>("[data-surface]"));
      navSections = NAV_ITEMS.flatMap((item) => {
        const el = document.getElementById(item.id);
        return el ? [{ id: item.id, el }] : [];
      });
    };

    const sampleViewport = () => {
      // The hero swaps its layout after mount, which replaces the #home marker
      const stale = navSections.some(({ el }) => !el.isConnected);
      if (surfaceNodes.length === 0 || navSections.length === 0 || stale) {
        refreshNodeCache();
      }

      const probeY = 44; // Vertical center of the top floating pill

      for (let i = surfaceNodes.length - 1; i >= 0; i--) {
        const node = surfaceNodes[i];
        const rect = node.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          const val = node.dataset.surface;
          if ((val === "dark" || val === "light") && val !== lastSurface) {
            lastSurface = val;
            setSurface(val);
          }
          break;
        }
      }

      const midY = window.innerHeight * 0.36;
      for (let i = navSections.length - 1; i >= 0; i--) {
        const { id, el } = navSections[i];
        const rect = el.getBoundingClientRect();
        if (rect.top <= midY && rect.bottom > 48) {
          if (id !== lastActiveId) {
            lastActiveId = id;
            setActiveId(id);
          }
          break;
        }
      }
    };

    let rafId = 0;
    const scheduleSample = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        sampleViewport();
      });
    };

    const observer = new IntersectionObserver(scheduleSample, {
      rootMargin: "-24px 0px -88% 0px",
      threshold: [0, 0.01, 0.5, 1],
    });

    const observeSurfaceNodes = () => {
      observer.disconnect();
      refreshNodeCache();
      surfaceNodes.forEach((node) => observer.observe(node));
    };

    const handleLifecycleRefresh = () => {
      observeSurfaceNodes();
      scheduleSample();
    };

    observeSurfaceNodes();
    sampleViewport();
    // Re-sample after initial paint & browser scroll restoration (e.g. reload at #contact)
    const postMountRaf = window.requestAnimationFrame(() => {
      sampleViewport();
    });
    const postRestoreTimer = window.setTimeout(sampleViewport, 120);

    window.addEventListener("scroll", scheduleSample, { passive: true });
    window.addEventListener("resize", scheduleSample, { passive: true });
    window.addEventListener("pageshow", handleLifecycleRefresh, { passive: true });
    window.addEventListener("load", handleLifecycleRefresh, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.cancelAnimationFrame(postMountRaf);
      window.clearTimeout(postRestoreTimer);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleSample);
      window.removeEventListener("resize", scheduleSample);
      window.removeEventListener("pageshow", handleLifecycleRefresh);
      window.removeEventListener("load", handleLifecycleRefresh);
    };
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        menuButtonRef.current?.focus();
      });
    }
  }, []);

  // Keyboard handling (Escape to close + Tab containment within open pill/drawer)
  useEffect(() => {
    if (!open) return;

    const focusTimer = window.requestAnimationFrame(() => {
      firstLinkRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu(true);
        return;
      }

      if (event.key === "Tab" && navContainerRef.current) {
        const focusable = Array.from(
          navContainerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const current = document.activeElement;

        if (event.shiftKey && current === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && current === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  const navigateTo = useCallback(
    (id: string) => {
      setOpen(false);
      if (document.getElementById(id)) {
        scrollToTarget(`#${id}`, { immediate: reduceMotion });
        if (typeof window !== "undefined" && window.history?.replaceState) {
          window.history.replaceState(null, "", `#${id}`);
        }
      }
    },
    [reduceMotion],
  );

  const activeItem = NAV_ITEMS.find((item) => item.id === activeId) ?? NAV_ITEMS[0];
  const isLight = surface === "light";

  return (
    <MotionConfig reducedMotion="user">
      <>
        {/* Subtle click-outside backdrop when command drawer is open */}
        <AnimatePresence>
          {open && (
            <motion.div
              key="nav-backdrop"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22 }}
              onClick={() => closeMenu(true)}
              className={`fixed inset-0 z-40 backdrop-blur-[2px] ${
                isLight ? "bg-black/15" : "bg-black/45"
              }`}
            />
          )}
        </AnimatePresence>

        {/* Top-center floating command pill + expandable frosted drawer */}
        <header
          ref={navContainerRef}
          data-site-nav
          className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center px-4 md:top-5"
        >
          <motion.nav
            aria-label="Primary navigation"
            initial={false}
            className={`pointer-events-auto flex items-center justify-between rounded-full transition-[width,background-color,border-color,color,box-shadow] duration-300 ease-out ${
              open
                ? "w-[min(calc(100vw-2rem),400px)]"
                : "w-[min(calc(100vw-2rem),276px)] sm:w-[308px]"
            } ${
              isLight ? "command-pill-light text-[#0D0F14]" : "command-pill-dark text-[#F4F5F8]"
            }`}
          >
            {/* Left: Menu Trigger (= / ×) */}
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="command-drawer"
              aria-label={open ? "Close navigation menu" : "Open navigation menu"}
              className={`group relative ml-1 flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full px-2.5 transition-colors ${
                isLight
                  ? "text-[#0D0F14]/80 hover:bg-black/[0.06] hover:text-[#0D0F14]"
                  : "text-white/80 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <span className="relative flex h-3.5 w-4 flex-col items-center justify-center">
                <span
                  aria-hidden="true"
                  className={`block h-[1.5px] w-4 rounded-full bg-current transition-transform duration-200 ${
                    open ? "translate-y-[0.75px] rotate-45" : "-translate-y-[3px]"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`block h-[1.5px] w-4 rounded-full bg-current transition-transform duration-200 ${
                    open ? "-translate-y-[0.75px] -rotate-45" : "translate-y-[3px]"
                  }`}
                />
              </span>
            </button>

            {/* Center: Telemetry Status Dot + Brand Mark + Active Section Index */}
            <a
              href="#home"
              onClick={(event) => {
                event.preventDefault();
                navigateTo("home");
              }}
              aria-label="Praja — Return to top"
              className="flex min-h-10 items-center gap-2 rounded-full px-2.5 text-sm font-semibold tracking-[-0.02em] transition-opacity hover:opacity-85"
            >
              <span aria-hidden="true" className="signal-dot h-2 w-2 shrink-0 rounded-full" />
              <span>Praja</span>
              {!open && (
                <span
                  aria-hidden="true"
                  className={`hidden font-mono text-[10px] tracking-[0.14em] sm:inline ${
                    isLight ? "text-[#0D0F14]/45" : "text-white/45"
                  }`}
                >
                  /{activeItem.index}
                </span>
              )}
            </a>

            {/* Right: Quick Contact Anchor */}
            <a
              href="#contact"
              onClick={(event) => {
                event.preventDefault();
                navigateTo("contact");
              }}
              aria-label="Jump to contact section"
              className={`mr-1 flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full px-2.5 transition-colors ${
                isLight
                  ? "text-[#0D0F14]/80 hover:bg-black/[0.06] hover:text-[#0D0F14]"
                  : "text-white/80 hover:bg-white/[0.08] hover:text-white"
              }`}
            >
              <Mail className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
              {open && (
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em]">
                  Contact
                </span>
              )}
            </a>
          </motion.nav>

          {/* Expandable Frosted Glass Command Drawer */}
          <AnimatePresence>
            {open && (
              <motion.div
                id="command-drawer"
                role="region"
                aria-label="Site sections"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: reduceMotion ? 0.12 : 0.28, ease: EASE }}
                className={`pointer-events-auto mt-2.5 w-[min(calc(100vw-2rem),400px)] overflow-hidden rounded-2xl ${
                  isLight
                    ? "command-drawer-light text-[#0D0F14]"
                    : "command-drawer-dark text-[#F4F5F8]"
                }`}
              >
                <nav aria-label="Section directory" className="px-4 py-6">
                  <ul className="flex flex-col items-center gap-1">
                    {NAV_ITEMS.map((item, idx) => {
                      const isActive = activeId === item.id;
                      return (
                        <li key={item.id} className="w-full">
                          <a
                            ref={idx === 0 ? firstLinkRef : undefined}
                            href={`#${item.id}`}
                            aria-current={isActive ? "location" : undefined}
                            onClick={(event) => {
                              event.preventDefault();
                              navigateTo(item.id);
                            }}
                            className={`group flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-center text-[15px] font-medium tracking-[-0.015em] transition-colors ${
                              isActive
                                ? isLight
                                  ? "bg-black/[0.06] text-[#0D0F14]"
                                  : "bg-white/[0.08] text-white"
                                : isLight
                                  ? "text-[#0D0F14]/70 hover:bg-black/[0.04] hover:text-[#0D0F14]"
                                  : "text-white/70 hover:bg-white/[0.05] hover:text-white"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`font-mono text-[10px] tracking-[0.14em] transition-colors ${
                                isActive
                                  ? "text-[var(--cyan-soft)]"
                                  : isLight
                                    ? "text-[#0D0F14]/35 group-hover:text-[#0D0F14]/60"
                                    : "text-white/35 group-hover:text-white/60"
                              }`}
                            >
                              {item.index}
                            </span>
                            <span>{item.label}</span>
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-[var(--signal-cyan)]"
                              />
                            )}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                {/* Bottom utility footer inside command drawer */}
                <div
                  className={`flex items-center justify-between border-t px-5 py-3.5 font-mono text-[10px] uppercase tracking-[0.16em] ${
                    isLight ? "border-black/10 text-[#0D0F14]/55" : "border-white/10 text-white/55"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <a
                      href={SOCIAL_LINKS.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex min-h-8 items-center transition-colors ${
                        isLight ? "hover:text-[#0D0F14]" : "hover:text-white"
                      }`}
                    >
                      LinkedIn
                    </a>
                    <a
                      href={SOCIAL_LINKS.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex min-h-8 items-center transition-colors ${
                        isLight ? "hover:text-[#0D0F14]" : "hover:text-white"
                      }`}
                    >
                      GitHub
                    </a>
                  </div>
                  <span className="select-none">© PRAJA 2026</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>
      </>
    </MotionConfig>
  );
}
