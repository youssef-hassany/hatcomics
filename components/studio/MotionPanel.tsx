"use client";

import { cn, display } from "@/components/ui/comic";
import { MOTION_EFFECTS, type Motion } from "@/lib/studio/motion";

type Props = { motion: Motion; onChange: (motion: Motion) => void };

/**
 * Temporary: lets us try panel transitions on a real comic. Once the final
 * set is picked this becomes a single Simple / Cinematic switch.
 */
export default function MotionPanel({ motion, onChange }: Props) {
  const cinematic = motion.style === "cinematic";
  return (
    <div
      role="region"
      aria-label="Panel transitions"
      className="absolute right-3 top-16 z-20 w-72 border-2 border-zinc-700 bg-black p-4 text-zinc-100 shadow-[4px_4px_0_0_#ea580c]"
    >
      <h3 className={`${display.className} text-xl tracking-wide`}>Transitions</h3>
      <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Style">
        {(["simple", "cinematic"] as const).map((style) => (
          <button
            key={style}
            type="button"
            role="radio"
            aria-checked={motion.style === style}
            onClick={() => onChange({ ...motion, style })}
            className={cn(
              "border-2 px-2.5 py-0.5 text-sm font-semibold capitalize transition-colors",
              "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
              motion.style === style ? "border-orange-500 text-orange-400" : "border-zinc-700 text-zinc-300 hover:border-zinc-400"
            )}
          >
            {style}
          </button>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={motion.flip}
          onChange={(e) => onChange({ ...motion, flip: e.target.checked })}
          className="h-4 w-4 accent-orange-600"
        />
        Page flip (both styles)
      </label>
      <fieldset className="mt-1.5 space-y-1.5" disabled={!cinematic}>
        <legend className="sr-only">Cinematic effects</legend>
        {MOTION_EFFECTS.map(({ key, label }) => (
          <label key={key} className={cn("flex items-center gap-2 text-sm", !cinematic && "opacity-40")}>
            <input
              type="checkbox"
              checked={motion[key]}
              onChange={(e) => onChange({ ...motion, [key]: e.target.checked })}
              className="h-4 w-4 accent-orange-600"
            />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
