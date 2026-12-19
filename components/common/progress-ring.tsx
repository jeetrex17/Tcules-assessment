import { cn } from "@/lib/utils";

type Props = { value: number; size?: number; className?: string; label?: string };

/** Small circular progress, 0..1. Turns green when complete. */
export function ProgressRing({ value, size = 16, className, label }: Props) {
  const stroke = 2;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn("shrink-0 -rotate-90", className)}
      role="img"
      aria-label={label ?? `${Math.round(v * 100)}% complete`}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={v >= 1 ? "var(--status-done)" : "var(--primary)"}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - v)}
        className="transition-[stroke-dashoffset] duration-500 ease-out"
      />
    </svg>
  );
}
