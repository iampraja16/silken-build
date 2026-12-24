import type Lenis from "lenis";
import type { VirtualScrollData } from "lenis";

export interface ScrollToTargetOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
  block?: ScrollLogicalPosition;
}

let lenisInstance: Lenis | null = null;

export function registerLenis(instance: Lenis | null): void {
  lenisInstance = instance;
}

export function getLenisInstance(): Lenis | null {
  return lenisInstance;
}

/** Sees every wheel and touch gesture before Lenis. False makes Lenis leave it alone. */
export type ScrollGate = (data: VirtualScrollData) => boolean;

let scrollGate: ScrollGate | null = null;

/** Returns the function that takes the gate away again. */
export function setScrollGate(gate: ScrollGate): () => void {
  scrollGate = gate;
  return () => {
    if (scrollGate === gate) scrollGate = null;
  };
}

export function passScrollGate(data: VirtualScrollData): boolean {
  return scrollGate ? scrollGate(data) : true;
}

export function pauseSmoothScroll(): void {
  lenisInstance?.stop();
}

export function resumeSmoothScroll(): void {
  lenisInstance?.start();
}

function resolveTargetElement(target: string | HTMLElement): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (typeof target !== "string") return target;
  if (target.startsWith("#")) {
    const id = target.slice(1);
    return id ? document.getElementById(id) : null;
  }
  return document.querySelector<HTMLElement>(target);
}

export function scrollToTarget(
  target: string | HTMLElement,
  options?: ScrollToTargetOptions,
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const immediate = Boolean(options?.immediate);

  if (lenisInstance && !immediate) {
    if (typeof target === "string" && !resolveTargetElement(target)) {
      return;
    }
    lenisInstance.scrollTo(target, {
      offset: options?.offset ?? 0,
      duration: options?.duration ?? 1.15,
      immediate: false,
    });
    return;
  }

  const element = resolveTargetElement(target);
  if (!element) return;

  element.scrollIntoView({
    behavior: immediate ? "auto" : "smooth",
    block: options?.block ?? "start",
  });
}
