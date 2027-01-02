"use client";

import React, { useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn, display } from "@/components/ui/comic";

export type PageTab<T extends string> = { id: T; label: string; Icon: LucideIcon };

/**
 * The open tab, kept in ?tab= so it survives reloads and can be linked to.
 * The first tab is the default and keeps a clean URL (no ?tab=).
 * Callers need a Suspense boundary (useSearchParams).
 */
export function useTabParam<T extends string>(tabs: readonly PageTab<T>[]) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const param = searchParams.get("tab");
  const active = (tabs.find((t) => t.id === param)?.id ?? tabs[0].id) as T;

  const select = (id: T) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id === tabs[0].id) params.delete("tab");
    else params.set("tab", id);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return [active, select] as const;
}

const columnsOnPhones = (tabs: number) => (tabs > 6 ? 2 : tabs > 4 ? 3 : tabs);

/** Big comic-style tab buttons (WAI-ARIA tabs: arrow keys move between them). */
export function PageTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
  idPrefix,
  className,
}: {
  tabs: readonly PageTab<T>[];
  active: T;
  onChange: (id: T) => void;
  /** Accessible name of the tab list, e.g. "Home". */
  label: string;
  /** Prefix for the tab and panel ids; pair with PageTabPanel. */
  idPrefix: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      // Equal columns on phones (rows of three for five or six tabs, of two for more), natural widths from sm up
      style={{ gridTemplateColumns: `repeat(${columnsOnPhones(tabs.length)}, minmax(0, 1fr))` }}
      className={cn("grid gap-3 sm:flex sm:flex-wrap sm:gap-4", className)}
    >
      {tabs.map(({ id, label: tabLabel, Icon }, index) => {
        const selected = id === active;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${id}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              display.className,
              "flex cursor-pointer items-center justify-center gap-2 border-4 px-2 py-2 text-lg tracking-wide transition-transform sm:px-6 sm:text-2xl motion-reduce:transition-none",
              "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300",
              selected
                ? "border-black bg-yellow-300 text-black shadow-[5px_5px_0_0_#ea580c]"
                : "border-zinc-600 bg-transparent text-zinc-200 hover:-translate-y-0.5 hover:border-zinc-100"
            )}
          >
            <Icon className="hidden h-5 w-5 sm:block" aria-hidden="true" />
            {tabLabel}
          </button>
        );
      })}
    </div>
  );
}

/** The open tab's content, labelled by its tab button. */
export function PageTabPanel({
  idPrefix,
  active,
  children,
}: {
  idPrefix: string;
  active: string;
  children: React.ReactNode;
}) {
  return (
    <div role="tabpanel" id={`${idPrefix}-panel-${active}`} aria-labelledby={`${idPrefix}-tab-${active}`}>
      {children}
    </div>
  );
}
