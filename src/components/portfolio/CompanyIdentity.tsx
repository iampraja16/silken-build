import unitedTractors from "@/assets/logo-united-tractors.png";
import jasaMarga from "@/assets/logo-jasa-marga-clean.png";

export function CompanyIdentity({
  company,
  logoOnly = false,
  compact = false,
}: {
  company: "ut" | "jm";
  logoOnly?: boolean;
  compact?: boolean;
}) {
  const name = company === "ut" ? "United Tractors" : "Jasa Marga";
  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white ${compact ? "size-7 p-1" : "size-12 p-1.5"}`}
      >
        <img
          src={company === "ut" ? unitedTractors : jasaMarga}
          alt={logoOnly ? `${name} logo` : ""}
          width="48"
          height="48"
          loading="lazy"
          className="h-full w-full object-contain"
        />
      </span>
      {!logoOnly && <span className="text-sm font-medium text-ink">{name}</span>}
    </div>
  );
}
