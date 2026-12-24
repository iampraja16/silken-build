import { useEffect, type ReactNode } from "react";
import { cancelFrame, frame } from "framer-motion";
import Lenis from "lenis";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import {
  getLenisInstance,
  passScrollGate,
  registerLenis,
  scrollToTarget,
} from "@/lib/smooth-scroll";

interface SmoothScrollProviderProps {
  children: ReactNode;
}

export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (prefersReducedMotion) {
      registerLenis(null);
      return;
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      syncTouch: false,
      autoRaf: false,
      virtualScroll: passScrollGate,
    });

    registerLenis(lenis);

    const update = (data: { timestamp: number }) => {
      lenis.raf(data.timestamp);
    };

    frame.update(update, true);

    const handleHashLinkClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const id = href.slice(1);
      if (!id || !document.getElementById(id)) return;

      event.preventDefault();
      if (window.location.hash !== href) {
        window.history.replaceState(null, "", href);
      }
      scrollToTarget(href);
    };

    document.addEventListener("click", handleHashLinkClick);

    return () => {
      document.removeEventListener("click", handleHashLinkClick);
      cancelFrame(update);
      if (getLenisInstance() === lenis) {
        registerLenis(null);
      }
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  return <>{children}</>;
}
