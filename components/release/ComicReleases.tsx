"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import {
  CaptionBox,
  ComicChip,
  HalftoneSection,
  Skeleton,
  display,
  textShadows,
} from "@/components/ui/comic";
import { useGetComicReleases } from "@/hooks/release/useGetComicReleases";
import { formatReleaseTypePlural, releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";
import AddReleaseButton from "./AddReleaseButton";
import ReleaseCard from "./ReleaseCard";
import ReleasePanel from "./ReleasePanel";

const PAGE_SIZE = 24;

const releaseGrid =
  "grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";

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
  initialReleases?: Release[]; // rendered on the server, before the API answers
}

const ComicReleases = ({
  comicId,
  comicImage,
  canManage = false,
  defaultOpen = true,
  initialReleases,
}: Props) => {
  const { data: releases, isPending } = useGetComicReleases(
    comicId,
    initialReleases,
  );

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
      <div className={releaseGrid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i}>
            <div className="aspect-[2/3] border-[3px] border-zinc-700 shadow-[4px_4px_0_0_#3f3f46]">
              <Skeleton className="h-full w-full" />
            </div>
            <Skeleton className="mt-3 h-4 w-2/3" />
            <Skeleton className="mt-2 h-3 w-1/3" />
          </div>
        ))}
      </div>
    );
  } else if (list.length === 0) {
    body = (
      <CaptionBox tone="white" className="w-fit">
        No releases yet. Use &ldquo;Add release&rdquo; to add a single issue or a whole range.
      </CaptionBox>
    );
  } else {
    body = (
      <>
        {/* Tabs: only the types this comic actually has */}
        <div className="mb-6 flex flex-wrap gap-3" role="group" aria-label="Release type">
          {groups.map(([type, group]) => (
            <ComicChip
              key={type}
              active={type === current}
              onClick={() => selectType(type)}
            >
              {formatReleaseTypePlural(type)} ({group.length})
            </ComicChip>
          ))}
        </div>

        {/* Quick find for long runs */}
        {items.length > PAGE_SIZE && (
          <div className="mb-8 w-full sm:w-80">
            <Input
              aria-label="Find a release"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisible(PAGE_SIZE);
              }}
              placeholder="Find by number or title, e.g. 300"
              leftIcon={<Search className="h-5 w-5" />}
            />
          </div>
        )}

        {/* Opened release, inline under the tabs */}
        {selected && (
          <div ref={panelRef} className="scroll-mt-6">
            <ReleasePanel
              key={selected.id}
              comicId={comicId}
              release={selected}
              fallbackImage={comicImage}
              prev={prev}
              next={next}
              onSelect={setSelectedId}
              onClose={() => setSelectedId(null)}
              canManage={canManage}
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <CaptionBox tone="white" size="sm" className="w-fit">
            No release matches &ldquo;{query}&rdquo;. Try just the number.
          </CaptionBox>
        ) : (
          <div className={releaseGrid}>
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
          <div className="mt-10 flex justify-center">
            <Button
              type="button"
              variant="secondary"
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
    <HalftoneSection variant="ink" width="6xl" className="py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="comic-releases-body"
            className={`${display.className} group flex items-center gap-3 text-4xl tracking-wide text-zinc-100 lg:text-5xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300`}
            style={{ textShadow: textShadows.orangeInk }}
          >
            <ChevronDown
              aria-hidden="true"
              strokeWidth={3}
              className={`h-8 w-8 transition-transform motion-reduce:transition-none ${
                isOpen ? "" : "-rotate-90"
              }`}
            />
            Releases
            {list.length > 0 && (
              <span
                className="border-2 border-black bg-yellow-300 px-2 text-2xl text-black"
                style={{ textShadow: "none" }}
              >
                {list.length}
              </span>
            )}
          </button>
        </h2>

        {canManage && <AddReleaseButton comicId={comicId} comicImage={comicImage} />}
      </div>

      {/* Collapsing keeps the selected release and tab in state */}
      {isOpen && (
        <div id="comic-releases-body" className="mt-8">
          {body}
        </div>
      )}
    </HalftoneSection>
  );
};

export default ComicReleases;
