"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";
import { cn, display } from "@/components/ui/comic";
import { formatReleaseTypePlural, sortReleases, thoughtReleaseLabel } from "@/lib/release";
import type { Release } from "@/types/Release";

/*
 * Searchable release picker (combobox) for book club thoughts. Type "13",
 * "#13", "vol 2" or part of a title; arrows move, Enter picks, Escape closes.
 * Empty value = the thought is about the comic in general.
 */

// Same order as the comic page's release tabs
const TYPE_ORDER = ["issue", "volume", "tpb", "omnibus"];
const typeRank = (type: string) => {
  const i = TYPE_ORDER.indexOf(type.toLowerCase());
  return i === -1 ? TYPE_ORDER.length : i;
};

/** Long runs (hundreds of issues) stay fast; typing narrows them down. */
const MAX_SHOWN = 60;

const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[#.,:]/g, " ")
    .replace(/\bvol(ume)?\.?\b/g, "volume ")
    .replace(/\biss(ue)?\.?\b/g, "issue ")
    .replace(/\s+/g, " ")
    .trim();

type Props = {
  releases: Release[];
  value: string;
  onChange: (releaseId: string) => void;
  /** Cover shown for releases without their own. */
  fallbackCover?: string | null;
  disabled?: boolean;
};

export default function ReleasePicker({ releases, value, onChange, fallbackCover, disabled }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const selected = releases.find((r) => r.id === value) ?? null;

  // Searchable text per release, built once
  const indexed = useMemo(
    () =>
      sortReleases(releases)
        .sort((a, b) => typeRank(a.releaseType) - typeRank(b.releaseType))
        .map((r) => ({
          release: r,
          label: thoughtReleaseLabel(r),
          text: normalize(`${thoughtReleaseLabel(r)} ${r.title} ${r.releaseType}`),
        })),
    [releases],
  );

  // Filter: every word must match; an exact number match ("13") comes first
  const matches = useMemo(() => {
    const q = normalize(query);
    if (!q) return indexed;
    const words = q.split(" ");
    const num = q.replace(/^(issue|volume) /, "");
    const hits = indexed.filter((item) => words.every((w) => item.text.includes(w)));
    const exact = (item: (typeof indexed)[number]) =>
      item.release.issueNumber?.toLowerCase() === num || item.release.volumeNumber?.toLowerCase() === num;
    return [...hits.filter(exact), ...hits.filter((h) => !exact(h))];
  }, [indexed, query]);

  const shown = matches.slice(0, MAX_SHOWN);

  // Group the visible results under type headings, keeping a flat index for the keyboard
  const groups = useMemo(() => {
    const map = new Map<string, { item: (typeof shown)[number]; index: number }[]>();
    shown.forEach((item, index) => {
      const key = item.release.releaseType;
      map.set(key, [...(map.get(key) ?? []), { item, index }]);
    });
    return [...map.entries()].sort(([a], [b]) => typeRank(a) - typeRank(b));
  }, [shown]);

  // Keep the highlighted option in range and in view
  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  // Close when clicking anywhere else
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const pick = (releaseId: string) => {
    onChange(releaseId);
    setQuery("");
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (open && shown[active]) {
        e.preventDefault(); // don't submit the form
        pick(shown[active].release.id);
      }
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const cover = (r: Release) => r.coverImage || fallbackCover;

  return (
    <div ref={wrapRef} className="flex flex-col gap-2">
      <label htmlFor={`${id}-input`} className={cn(display.className, "text-xl tracking-wide")}>
        Which release? <span className="text-base text-zinc-400">(optional)</span>
      </label>

      {selected ? (
        // Picked: show it as a card with a way to change or clear it
        <div className="flex items-center gap-3 border-4 border-black bg-white p-2 pe-3 text-black shadow-[4px_4px_0_0_#ea580c]">
          <Cover src={cover(selected)} />
          <div className="min-w-0 flex-1">
            <p className={`${display.className} text-xl leading-tight tracking-wide`}>
              {thoughtReleaseLabel(selected)}
            </p>
            {selected.title !== thoughtReleaseLabel(selected) && (
              <p dir="auto" className="truncate text-sm font-medium text-zinc-600">
                {selected.title}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange("");
              requestAnimationFrame(() => {
                setOpen(true);
                inputRef.current?.focus();
              });
            }}
            className="text-sm font-bold underline decoration-2 underline-offset-2 hover:text-orange-600 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
          >
            Change
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange("")}
            aria-label="Remove release"
            className="border-2 border-black p-1 hover:bg-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
          >
            <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && shown[active] ? `${id}-opt-${active}` : undefined}
            aria-describedby={`${id}-hint`}
            autoComplete="off"
            value={query}
            disabled={disabled}
            placeholder={`Search ${releases.length} releases: "13", "vol 2"…`}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onKeyDown={onKeyDown}
            className="w-full border-4 border-black bg-white py-3 pe-4 ps-11 text-lg font-medium text-black placeholder-zinc-500 shadow-[4px_4px_0_0_#ea580c] transition-shadow focus:shadow-[6px_6px_0_0_#facc15] focus:outline-none disabled:opacity-60 motion-reduce:transition-none"
          />

          {open && (
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label="Releases"
              className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto border-4 border-black bg-white text-black shadow-[6px_6px_0_0_#000]"
            >
              {shown.length === 0 ? (
                <p className="px-4 py-3 text-base font-medium text-zinc-600">
                  No release matches “{query}”.
                </p>
              ) : (
                groups.map(([type, items]) => (
                  <div key={type} role="group" aria-label={formatReleaseTypePlural(type)}>
                    <p
                      className={`${display.className} sticky top-0 z-10 border-b-2 border-black bg-yellow-300 px-3 py-0.5 text-lg tracking-wide`}
                      aria-hidden="true"
                    >
                      {formatReleaseTypePlural(type)}
                    </p>
                    {items.map(({ item, index }) => (
                      <div
                        key={item.release.id}
                        id={`${id}-opt-${index}`}
                        data-index={index}
                        role="option"
                        aria-selected={index === active}
                        // pointerdown keeps focus in the input
                        onPointerDown={(e) => e.preventDefault()}
                        onClick={() => pick(item.release.id)}
                        onMouseMove={() => setActive(index)}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 border-b border-zinc-200 px-3 py-2",
                          index === active && "bg-orange-100",
                        )}
                      >
                        <Cover src={cover(item.release)} small />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold leading-tight">{item.label}</p>
                          {item.release.title !== item.label && (
                            <p dir="auto" className="truncate text-sm text-zinc-600">
                              {item.release.title}
                            </p>
                          )}
                        </div>
                        {item.release.releaseDate && (
                          <span className="shrink-0 text-sm text-zinc-500">
                            {new Date(item.release.releaseDate).getFullYear()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))
              )}
              {matches.length > MAX_SHOWN && (
                <p className="px-4 py-2 text-sm font-medium text-zinc-600">
                  Showing {MAX_SHOWN} of {matches.length}. Type a number to narrow it down.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <p id={`${id}-hint`} className="text-base text-zinc-400">
        Talking about a specific issue or volume? Pick it so readers know where you are. Leave it
        empty for the comic as a whole.
      </p>
    </div>
  );
}

function Cover({ src, small = false }: { src?: string | null; small?: boolean }) {
  const size = small ? "h-12 w-8" : "h-16 w-11";
  return src ? (
    <img src={src} alt="" loading="lazy" className={`${size} shrink-0 border-2 border-black object-cover`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center border-2 border-black bg-zinc-200`}>
      <BookOpen className="h-4 w-4 text-zinc-500" aria-hidden="true" />
    </span>
  );
}
