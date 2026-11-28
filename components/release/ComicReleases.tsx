"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetComicReleases } from "@/hooks/release/useGetComicReleases";
import { formatReleaseTypePlural, releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";
import AddReleaseButton from "./AddReleaseButton";
import ReleaseCard from "./ReleaseCard";
import ReleasePanel from "./ReleasePanel";

const PAGE_SIZE = 24;

// Tab order; any other type goes after these, alphabetically
const TYPE_ORDER = ["issue", "volume", "tpb", "omnibus"];

const typeRank = (type: string) => {
  const i = TYPE_ORDER.indexOf(type.toLowerCase());
  return i === -1 ? TYPE_ORDER.length : i;
};

interface Props {
  comicId: string;
  comicImage?: string | null; // fallback cover for releases without one
  canManage?: boolean; // shows the "Add release" button
  defaultOpen?: boolean; // whether the section starts expanded
}

const ComicReleases = ({
  comicId,
  comicImage,
  canManage = false,
  defaultOpen = true,
}: Props) => {
  const { data: releases, isPending } = useGetComicReleases(comicId);

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const panelRef = useRef<HTMLDivElement>(null);

  // Bring the panel into view whenever a release is opened or switched
  useEffect(() => {
    if (selectedId) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selectedId]);

  const list = useMemo(() => releases ?? [], [releases]);

  // The API already returns releases in natural order, so grouping keeps it
  const groups = useMemo(() => {
    const map = new Map<string, Release[]>();
    for (const release of list) {
      const group = map.get(release.releaseType) ?? [];
      group.push(release);
      map.set(release.releaseType, group);
    }
    return [...map.entries()].sort(
      ([a], [b]) => typeRank(a) - typeRank(b) || a.localeCompare(b),
    );
  }, [list]);

  // One-shots and graphic novels: nothing to show regular readers
  if (!isPending && list.length === 0 && !canManage) return null;

  const types = groups.map(([type]) => type);
  const current =
    activeType && types.includes(activeType) ? activeType : types[0];
  const items = groups.find(([type]) => type === current)?.[1] ?? [];

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter((r) =>
        `${releaseLabel(r)} ${r.title}`.toLowerCase().includes(q),
      )
    : items;
  const shown = filtered.slice(0, visible);

  // Prev/next inside the open tab (full list, not the filtered one)
  const selected = selectedId
    ? (list.find((r) => r.id === selectedId) ?? null)
    : null;
  const selectedIndex = selected
    ? items.findIndex((r) => r.id === selected.id)
    : -1;
  const prev = selectedIndex > 0 ? items[selectedIndex - 1] : null;
  const next =
    selectedIndex >= 0 && selectedIndex < items.length - 1
      ? items[selectedIndex + 1]
      : null;

  const selectType = (type: string) => {
    setActiveType(type);
    setSelectedId(null);
    setQuery("");
    setVisible(PAGE_SIZE);
  };

  // clicking the open release's card again closes it
  const toggleRelease = (id: string) =>
    setSelectedId((currentId) => (currentId === id ? null : id));

  let body: React.ReactNode;

  if (isPending) {
    body = (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2 animate-pulse">
            <div className="aspect-[2/3] rounded-xl bg-zinc-800" />
            <div className="h-3 w-2/3 rounded bg-zinc-800" />
            <div className="h-3 w-1/3 rounded bg-zinc-800" />
          </div>
        ))}
      </div>
    );
  } else if (list.length === 0) {
    body = (
      <p className="text-zinc-400">
        No releases yet. Add a single release or a whole range.
      </p>
    );
  } else {
    body = (
      <>
        {/* Tabs: only the types this comic actually has */}
        <div className="flex flex-wrap gap-2 mb-4">
          {groups.map(([type, group]) => (
            <button
              key={type}
              type="button"
              onClick={() => selectType(type)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                type === current
                  ? "bg-orange-600 text-white"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {formatReleaseTypePlural(type)} ({group.length})
            </button>
          ))}
        </div>

        {/* Quick find for long runs */}
        {items.length > PAGE_SIZE && (
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder="Find by number or title, e.g. 300"
            className="w-full sm:w-72 mb-4 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
          />
        )}

        {/* Opened release, inline under the tabs */}
        {selected && (
          <div ref={panelRef} className="scroll-mt-4">
            <ReleasePanel
              key={selected.id}
              comicId={comicId}
              release={selected}
              fallbackImage={comicImage}
              prev={prev}
              next={next}
              onSelect={setSelectedId}
              onClose={() => setSelectedId(null)}
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="text-zinc-400">No matches.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {shown.map((release) => (
              <ReleaseCard
                key={release.id}
                release={release}
                fallbackImage={comicImage}
                isSelected={release.id === selectedId}
                onSelect={toggleRelease}
              />
            ))}
          </div>
        )}

        {filtered.length > shown.length && (
          <div className="flex justify-center mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}
            >
              Show more ({filtered.length - shown.length} left)
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <section className="bg-zinc-900 border-t border-zinc-800 p-4">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-bold text-2xl">
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="comic-releases-body"
            className="flex items-center gap-2 cursor-pointer hover:text-orange-400 transition-colors"
          >
            <ChevronDown
              className={`w-6 h-6 transition-transform ${
                isOpen ? "" : "-rotate-90"
              }`}
            />
            Releases
            {list.length > 0 && (
              <span className="text-base font-normal text-zinc-400">
                ({list.length})
              </span>
            )}
          </button>
        </h3>

        {canManage && <AddReleaseButton comicId={comicId} />}
      </div>

      {/* Collapsing keeps the selected release and tab in state */}
      {isOpen && (
        <div id="comic-releases-body" className="mt-4">
          {body}
        </div>
      )}
    </section>
  );
};

export default ComicReleases;
