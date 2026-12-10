import { cn } from "./utils";

type Props = {
  /** Set when the placeholder sits on a light (paper) background. */
  onLight?: boolean;
  /** Size and shape, e.g. "h-6 w-3/4" or "aspect-[2/3] w-full". */
  className?: string;
};

/**
 * Flat loading placeholder. Square corners and no shimmer gradient, so loading
 * screens keep the printed-page look. Compose these into card-shaped skeletons.
 */
export function Skeleton({ onLight = false, className }: Props) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse motion-reduce:animate-none",
        onLight ? "bg-zinc-300" : "bg-zinc-800",
        className
      )}
    />
  );
}
