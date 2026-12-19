import { UserRoundIcon } from "lucide-react";
import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase();
}

/** Stable hue per name, so a person always has the same colour. */
function hueFor(name: string) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

const SIZES = {
  xs: "size-5 text-[9px]",
  sm: "size-6 text-[10px]",
  md: "size-8 text-xs",
  lg: "size-11 text-sm",
} as const;

type Props = { name: string | null; size?: keyof typeof SIZES; className?: string };

export function PersonAvatar({ name, size = "sm", className }: Props) {
  if (!name) {
    return (
      <span
        className={cn(
          "inline-grid shrink-0 place-items-center rounded-full border border-dashed border-muted-foreground/50 text-muted-foreground",
          SIZES[size],
          className,
        )}
        title="Unassigned"
        aria-label="Unassigned"
      >
        <UserRoundIcon className="size-[60%]" aria-hidden />
      </span>
    );
  }
  const hue = hueFor(name);
  return (
    <span
      className={cn(
        "inline-grid shrink-0 select-none place-items-center rounded-full font-semibold tracking-tight ring-2 ring-background",
        SIZES[size],
        className,
      )}
      style={{
        backgroundColor: `oklch(0.9 0.06 ${hue})`,
        color: `oklch(0.35 0.09 ${hue})`,
      }}
      title={name}
      aria-label={name}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names, max = 4, size = "sm" }: { names: string[]; max?: number; size?: keyof typeof SIZES }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <div className="flex items-center -space-x-1.5" aria-label={`${names.length} people: ${names.join(", ")}`}>
      {shown.map((n) => (
        <PersonAvatar key={n} name={n} size={size} />
      ))}
      {extra > 0 && (
        <span className={cn("inline-grid place-items-center rounded-full bg-muted font-medium text-muted-foreground ring-2 ring-background", SIZES[size])}>
          +{extra}
        </span>
      )}
    </div>
  );
}
