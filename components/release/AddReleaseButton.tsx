"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/Textarea";
import { ComicChip, ComicSelect, FormMessage } from "@/components/ui/comic";
import { useCreateRelease } from "@/hooks/release/useCreateRelease";
import { useCreateBulkReleases } from "@/hooks/release/useCreateBulkReleases";

// Adjust to your real ReleaseType enum values
const RELEASE_TYPES = [
  { value: "issue", label: "Issue" },
  { value: "volume", label: "Volume" },
  { value: "tpb", label: "TPB" },
  { value: "omnibus", label: "Omnibus" },
];

// Types numbered with volumeNumber instead of issueNumber.
// Keep in sync with `usesVolumeNumber` in release.service.ts
const VOLUME_TYPES = ["volume", "tpb", "omnibus"];

const MAX_BULK = 500;

const emptySingle = {
  title: "",
  number: "",
  releaseDate: "",
  pageCount: "",
  coverImage: "",
  description: "",
};

const emptyBulk = {
  start: "1",
  end: "",
  titleTemplate: "",
  skipExisting: true,
};

type Mode = "single" | "bulk";

interface Props {
  comicId: string;
}

export default function AddReleaseButton({ comicId }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("single");
  const [releaseType, setReleaseType] = useState("issue");
  const [single, setSingle] = useState(emptySingle);
  const [bulk, setBulk] = useState(emptyBulk);
  const [message, setMessage] = useState<string | null>(null);

  const createRelease = useCreateRelease();
  const createBulk = useCreateBulkReleases();

  const isVolume = VOLUME_TYPES.includes(releaseType);
  const numberLabel = isVolume ? "Volume number" : "Issue number";
  const activeMutation = mode === "single" ? createRelease : createBulk;
  const isPending = activeMutation.isPending;
  const error = activeMutation.error?.message;

  // Bulk preview
  const start = Number(bulk.start);
  const end = Number(bulk.end);
  const hasRange = bulk.start !== "" && bulk.end !== "";
  const count = hasRange && end >= start ? end - start + 1 : 0;
  const bulkValid =
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    count > 0 &&
    count <= MAX_BULK;
  const template =
    bulk.titleTemplate.trim() || (isVolume ? "Volume {n}" : "Issue #{n}");
  const previewTitle = (n: number) => template.replaceAll("{n}", String(n));

  const resetAll = () => {
    setSingle(emptySingle);
    setBulk(emptyBulk);
    setMessage(null);
    createRelease.reset();
    createBulk.reset();
  };

  const handleClose = () => {
    setIsOpen(false);
    resetAll();
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setMessage(null);
    createRelease.reset();
    createBulk.reset();
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    createRelease.mutate(
      {
        comicId,
        releaseType,
        releaseTitle: single.title,
        issueNumber: !isVolume ? single.number || undefined : undefined,
        volumeNumber: isVolume ? single.number || undefined : undefined,
        releaseDate: single.releaseDate || undefined,
        pageCount: single.pageCount ? Number(single.pageCount) : undefined,
        coverImage: single.coverImage || undefined,
        description: single.description || undefined,
      },
      {
        onSuccess: () => {
          setMessage(`Added "${single.title}"`);
          setSingle(emptySingle); // stay open so you can add the next one
        },
      },
    );
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    createBulk.mutate(
      {
        comicId,
        releaseType,
        start,
        end,
        titleTemplate: bulk.titleTemplate.trim() || undefined,
        skipExisting: bulk.skipExisting,
      },
      {
        onSuccess: ({ created, skipped }) => {
          setMessage(
            `${created} release${created === 1 ? "" : "s"} added` +
              (skipped.length
                ? `, ${skipped.length} skipped (already existed)`
                : ""),
          );
        },
      },
    );
  };

  return (
    <>
      <Button type="button" onClick={() => setIsOpen(true)}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Add release
      </Button>

      {/* Rendered only when open to avoid a portal hydration mismatch */}
      {isOpen && (
        <Modal isOpen={isOpen} onClose={handleClose} title="Add releases">
          {/* Mode toggle */}
          <div className="mb-6 flex gap-3" role="group" aria-label="How many releases">
            <ComicChip
              active={mode === "single"}
              onClick={() => switchMode("single")}
            >
              Single release
            </ComicChip>
            <ComicChip
              active={mode === "bulk"}
              onClick={() => switchMode("bulk")}
            >
              Range of releases
            </ComicChip>
          </div>

          <form
            onSubmit={mode === "single" ? handleSingleSubmit : handleBulkSubmit}
            className="space-y-5"
          >
            <ComicSelect
              label="Type"
              value={releaseType}
              onChange={(e) => setReleaseType(e.target.value)}
            >
              {RELEASE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </ComicSelect>

            {mode === "single" ? (
              <>
                <Input
                  label="Title"
                  required
                  placeholder="e.g. Batman #300"
                  value={single.title}
                  onChange={(e) =>
                    setSingle({ ...single, title: e.target.value })
                  }
                />

                <Input
                  label={numberLabel}
                  required={releaseType === "issue"}
                  placeholder="e.g. 300, 1.1, 1A, Annual"
                  value={single.number}
                  onChange={(e) =>
                    setSingle({ ...single, number: e.target.value })
                  }
                />

                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Release date"
                    type="date"
                    value={single.releaseDate}
                    onChange={(e) =>
                      setSingle({ ...single, releaseDate: e.target.value })
                    }
                  />
                  <Input
                    label="Page count"
                    type="number"
                    min={1}
                    value={single.pageCount}
                    onChange={(e) =>
                      setSingle({ ...single, pageCount: e.target.value })
                    }
                  />
                </div>

                <Input
                  label="Cover image URL"
                  type="url"
                  placeholder="https://..."
                  value={single.coverImage}
                  onChange={(e) =>
                    setSingle({ ...single, coverImage: e.target.value })
                  }
                />

                <Textarea
                  label="Description"
                  value={single.description}
                  onChange={(e) =>
                    setSingle({ ...single, description: e.target.value })
                  }
                />
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="From"
                    type="number"
                    min={0}
                    required
                    value={bulk.start}
                    onChange={(e) =>
                      setBulk({ ...bulk, start: e.target.value })
                    }
                  />
                  <Input
                    label="To"
                    type="number"
                    min={0}
                    required
                    value={bulk.end}
                    onChange={(e) => setBulk({ ...bulk, end: e.target.value })}
                  />
                </div>

                <Input
                  label="Title template (optional)"
                  placeholder={isVolume ? "Volume {n}" : "Issue #{n}"}
                  helperText="{n} is replaced by the number, e.g. Batman #{n}"
                  value={bulk.titleTemplate}
                  onChange={(e) =>
                    setBulk({ ...bulk, titleTemplate: e.target.value })
                  }
                />

                <label className="flex cursor-pointer items-center gap-3 text-base font-semibold text-zinc-200">
                  <input
                    type="checkbox"
                    className="h-5 w-5 cursor-pointer accent-orange-600"
                    checked={bulk.skipExisting}
                    onChange={(e) =>
                      setBulk({ ...bulk, skipExisting: e.target.checked })
                    }
                  />
                  Skip numbers that already exist
                </label>

                {/* Preview */}
                {hasRange && (
                  <FormMessage tone={bulkValid ? "info" : "error"}>
                    {bulkValid
                      ? count === 1
                        ? `Will create 1 release: ${previewTitle(start)}`
                        : `Will create ${count} releases: ${previewTitle(start)} … ${previewTitle(end)}`
                      : count > MAX_BULK
                        ? `You can create at most ${MAX_BULK} at once`
                        : 'Set "To" to a number equal to or above "From".'}
                  </FormMessage>
                )}
              </>
            )}

            {error && <FormMessage tone="error">{error}</FormMessage>}
            {message && <FormMessage tone="success">{message}</FormMessage>}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={handleClose}>
                Close
              </Button>
              <Button
                type="submit"
                isLoading={isPending}
                disabled={mode === "bulk" && !bulkValid}
              >
                {mode === "single" ? "Add release" : "Add releases"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
