import React from "react";
import { cn } from "@/components/ui/comic";

interface Props {
  /** Lucide icon component, e.g. Heart or Bookmark. Filled when active. */
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  active: boolean;
  count: number;
  /** Accessible name, e.g. "Like" or "Bookmark". */
  label: string;
  onClick: () => void;
}

/** Like / bookmark toggle with a count. Active = filled orange icon. */
const ReactionButton = ({ Icon, active, count, label, onClick }: Props) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    aria-label={`${label} (${count})`}
    className={cn(
      "inline-flex cursor-pointer items-center gap-1.5 px-2 py-0.5 text-sm font-bold transition-colors motion-reduce:transition-none",
      "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
      active ? "text-orange-500" : "opacity-70 hover:text-orange-500 hover:opacity-100"
    )}
  >
    <Icon className={cn("h-4 w-4", active && "fill-current")} aria-hidden />
    <span>{count}</span>
  </button>
);

export default ReactionButton;
