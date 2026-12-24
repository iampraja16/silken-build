import { ArrowDown } from "lucide-react";

export function HeroCaption() {
  return (
    <p className="max-w-xl text-balance text-base leading-relaxed text-white">
      <span aria-hidden="true" className="block">
        Muhamad Praja Dewanata, AIoT Engineer.
      </span>{" "}
      <span className="text-white/68">
        Embedded hardware, edge computing, computer vision and industrial AI.
      </span>
    </p>
  );
}

export function ExploreButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F5F8] px-6 py-2.5 text-sm font-semibold text-[#06070B] transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-cyan,#4fd1e8)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070B] active:scale-[0.98]"
    >
      Explore Works
      <ArrowDown
        aria-hidden="true"
        className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5"
      />
    </button>
  );
}
