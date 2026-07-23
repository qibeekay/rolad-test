import { type ReactNode } from "react";

interface KpiCardProps {
  title: string;
  value: string | number | ReactNode;
  subtext: string;
  icon: ReactNode;
  variant?: "default" | "risk" | "success" | "warning";
  onClick?: () => void;
  isProminent?: boolean;
}

export default function KpiCard({
  title,
  value,
  subtext,
  icon,
  variant = "default",
  onClick,
  isProminent = false,
}: KpiCardProps) {
  const isRisk = variant === "risk";

  // Premium prominent visual highlighting using brand gradient
  const cardBg = isProminent
    ? "bg-gradient-to-br from-brand-teal to-brand-teal/90 text-white border-transparent shadow-lg scale-[1.01] hover:scale-[1.03]"
    : "bg-white border border-border-warm hover:border-brand-teal/35";

  // Color classes for premium light theme using brand palette
  const valueColor = isProminent
    ? "text-white"
    : isRisk
      ? "text-status-missed"
      : "text-charcoal";

  const subtextColor = isProminent
    ? "text-white/80"
    : isRisk
      ? "text-status-missed"
      : "text-brand-teal";

  // Icon container styles matching the light theme rounded border
  const iconContainerStyles = isProminent
    ? "border-white/20 text-white bg-white/10"
    : isRisk
      ? "border-status-missed/30 text-status-missed bg-status-missed/5"
      : "border-brand-teal/20 text-brand-teal bg-brand-teal/5";

  return (
    <div
      onClick={onClick}
      className={`${cardBg} ${onClick ? "cursor-pointer" : ""} transition-all duration-200 p-4 rounded-2xl flex justify-between items-start shadow-sm hover:shadow-md relative overflow-hidden group`}
    >
      {/* Subtle brand glow on hover (only for non-prominent cards) */}
      {!isProminent && (
        <div className="absolute inset-0 bg-linear-to-br from-brand-teal/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      )}

      <div className="space-y-2.5 z-10">
        {/* Title */}
        <p
          className={`text-[8px] tracking-wider font-medium uppercase ${isProminent ? "text-white/70" : "text-muted-gray"}`}
        >
          {title}
        </p>

        {/* Value */}
        <p
          className={`text-[19px] xl:text-[21px] font-bold leading-none mt-2 tracking-tight font-sans ${valueColor}`}
        >
          {value}
        </p>

        {/* Subtext */}
        <p
          className={`text-[10px] font-semibold tracking-wide ${subtextColor}`}
        >
          {subtext}
        </p>
      </div>

      {/* Circular/Rounded Icon Container */}
      <div
        className={`w-7 h-7 flex items-center justify-center rounded-lg border ${iconContainerStyles} shrink-0 transition-transform duration-200 group-hover:scale-105 z-10`}
      >
        {icon}
      </div>
    </div>
  );
}
