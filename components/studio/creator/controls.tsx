"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Check, ChevronDown, Pipette, Plus } from "lucide-react";
import { cn, display } from "@/components/ui/comic";
import { isNone, NONE, PALETTE, QUICK } from "@/lib/studio/creator/colors";
import { keyNames } from "@/lib/studio/creator/screen";

/** Keyboard focus ring used all over the editor. */
export const focusRing = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-1 focus-visible:outline-orange-500";

/** A titled group of controls on paper. */
export function Group({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-b-2 border-zinc-300 px-4 py-3.5 last:border-b-0", className)}>
      {title && (
        <div className="mb-2 flex min-h-6 items-center justify-between gap-2">
          <h3 className={cn(display.className, "text-lg leading-none tracking-wide")}>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Small button for paper surfaces: white, thin ink line. */
export function PaperButton({ active, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 border-2 border-black px-2.5 text-sm font-bold text-black transition-colors motion-reduce:transition-none",
        active ? "bg-yellow-300" : "bg-white hover:bg-yellow-100",
        "disabled:pointer-events-none disabled:opacity-40",
        focusRing,
        className
      )}
      {...rest}
    />
  );
}

export function Segmented<T extends string | number>({ label, value, options, onChange, className }: { label: string; value: T | null; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("flex border-2 border-black bg-white", className)}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          aria-label={o.title}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex min-h-8 min-w-0 flex-1 cursor-pointer items-center justify-center px-1.5 text-sm font-bold text-black",
            i > 0 && "border-l-2 border-black",
            o.value === value ? "bg-yellow-300" : "hover:bg-yellow-100",
            focusRing
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, onDone, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; onDone?: () => void; format?: (v: number) => string }) {
  return (
    <label className="block text-sm font-semibold">
      <span className="flex items-baseline justify-between gap-2">
        {label}
        <span className="tabular-nums opacity-60">{format ? format(value) : Math.round(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onDone}
        className={cn("mt-1 block h-5 w-full cursor-pointer accent-orange-600", focusRing)}
      />
    </label>
  );
}

export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
      <span className="relative mt-px h-4.5 w-4.5 shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className={cn("peer absolute inset-0 m-0 cursor-pointer appearance-none border-2 border-black bg-white checked:bg-orange-600", focusRing)} />
        <Check className="pointer-events-none absolute inset-[3px] hidden h-3 w-3 text-white peer-checked:block" strokeWidth={4.5} aria-hidden="true" />
      </span>
      <span>
        {label}
        {hint && <span className="block font-medium opacity-65">{hint}</span>}
      </span>
    </label>
  );
}

const checker = "bg-[conic-gradient(#d4d4d8_25%,#fff_0_50%,#d4d4d8_0_75%,#fff_0)] [background-size:10px_10px]";

export function Swatch({ color, active, label, onPick, small }: { color: string; active?: boolean; label?: string; onPick: () => void; small?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label ?? (isNone(color) ? "No colour" : color)}
      title={label ?? (isNone(color) ? "No colour" : color)}
      aria-pressed={active}
      onClick={onPick}
      className={cn("relative cursor-pointer border-2 border-black", small ? "h-6 w-6" : "h-7 w-full", isNone(color) && checker, active && "z-[1] outline outline-[3px] outline-offset-1 outline-orange-500", focusRing)}
      style={isNone(color) ? undefined : { backgroundColor: color }}
    />
  );
}

const RECENT = "studio:creator:colors";

function useRecent(): [string[], (c: string) => void] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT) ?? "[]");
      if (Array.isArray(saved)) setList(saved.filter((c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c)).slice(0, 8));
    } catch {
      // Nothing saved yet.
    }
  }, []);
  const add = (c: string) =>
    setList((old) => {
      const next = [c, ...old.filter((o) => o !== c)].slice(0, 8);
      localStorage.setItem(RECENT, JSON.stringify(next));
      return next;
    });
  return [list, add];
}

type EyeDropper = { open(): Promise<{ sRGBHex: string }> };

/** Every colour in one place: quick row, full palette, recent ones, any colour. */
export function ColorField({ label, value, onChange, none = false, choices, startOpen = false }: { label: string; value: string; onChange: (c: string) => void; none?: boolean; choices?: readonly string[]; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [recent, remember] = useRecent();
  const [canPick] = useState(() => typeof window !== "undefined" && "EyeDropper" in window);
  const input = useRef<HTMLInputElement>(null);
  const quick = choices ?? QUICK;
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={cn("flex min-h-8 w-full cursor-pointer items-center gap-2.5 text-left text-sm font-semibold", focusRing)}>
        <span className={cn("h-6 w-6 shrink-0 border-2 border-black", isNone(value) && checker)} style={isNone(value) ? undefined : { backgroundColor: value }} />
        <span className="flex-1">{label}</span>
        <ChevronDown className={cn("h-4 w-4 transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-2 max-w-sm space-y-2">
          <div className="grid grid-cols-6 gap-1.5">
            {none && <Swatch color={NONE} active={isNone(value)} onPick={() => onChange(NONE)} />}
            {quick.map((c) => (
              <Swatch key={c} color={c} active={c === value} onPick={() => onChange(c)} />
            ))}
          </div>
          {!choices && (
            <div className="grid grid-cols-10 gap-0.5" role="group" aria-label="All colours">
              {PALETTE.flat().map((c, i) => (
                <button key={`${c}${i}`} type="button" aria-label={c} title={c} aria-pressed={c === value} onClick={() => onChange(c)} className={cn("aspect-square w-full cursor-pointer", c === value ? "outline outline-[3px] outline-orange-500" : "hover:outline hover:outline-2 hover:outline-black", focusRing)} style={{ backgroundColor: c }} />
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => input.current?.click()} className={cn("flex h-7 cursor-pointer items-center gap-1 border-2 border-black bg-white px-2 text-xs font-bold hover:bg-yellow-100", focusRing)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Any colour
            </button>
            {canPick && (
              <button
                type="button"
                aria-label="Pick a colour from the screen"
                title="Pick a colour from the screen"
                onClick={async () => {
                  try {
                    const Dropper = (window as unknown as { EyeDropper: new () => EyeDropper }).EyeDropper;
                    const { sRGBHex } = await new Dropper().open();
                    onChange(sRGBHex);
                    remember(sRGBHex);
                  } catch {
                    // Closed without picking.
                  }
                }}
                className={cn("flex h-7 w-8 cursor-pointer items-center justify-center border-2 border-black bg-white hover:bg-yellow-100", focusRing)}
              >
                <Pipette className="h-3.5 w-3.5" />
              </button>
            )}
            {recent.map((c) => (
              <Swatch key={c} small color={c} active={c === value} onPick={() => onChange(c)} />
            ))}
            <input
              ref={input}
              type="color"
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ea580c"}
              onChange={(e) => onChange(e.target.value)}
              onBlur={(e) => remember(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/** A button on the black bars. */
export function BarButton({ label, active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  const name = keyNames(label);
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-1.5 text-sm font-bold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white motion-reduce:transition-none",
        "disabled:pointer-events-none disabled:opacity-30",
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-yellow-300",
        active && "bg-orange-600 text-white hover:bg-orange-600",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Closes a pop-up on Escape or a click outside it. */
export function useDismiss(open: boolean, close: () => void, ref: React.RefObject<HTMLElement | null>) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) latest.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      latest.current();
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key, true);
    };
  }, [open, ref]);
}
