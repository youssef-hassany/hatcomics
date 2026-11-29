"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/modal";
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

const fieldClass =
  "w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-200";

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
      <Button onClick={() => setIsOpen(true)}>
        <Plus className="w-4 h-4 mr-1" />
        Add release
      </Button>

      {/* Rendered only when open to avoid a portal hydration mismatch */}
      {isOpen && (
        <Modal isOpen={isOpen} onClose={handleClose}>
          <h2 className="text-xl font-bold text-zinc-100 mb-4">Add releases</h2>

          {/* Mode toggle */}
          <div className="flex gap-2 mb-4">
            <Button
              type="button"
              variant={mode === "single" ? "primary" : "outline"}
              onClick={() => switchMode("single")}
            >
              Single
            </Button>
            <Button
              type="button"
              variant={mode === "bulk" ? "primary" : "outline"}
              onClick={() => switchMode("bulk")}
            >
              Multple Releases
            </Button>
          </div>

          <form
            onSubmit={mode === "single" ? handleSingleSubmit : handleBulkSubmit}
            className="space-y-4"
          >
            {/* Release type */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-zinc-300">
                Type
              </label>
              <select
                className={fieldClass}
                value={releaseType}
                onChange={(e) => setReleaseType(e.target.value)}
              >
                {RELEASE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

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
                  required={releaseType === "ISSUE"}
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

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-zinc-300">
                    Description
                  </label>
                  <textarea
                    className={`${fieldClass} min-h-24`}
                    value={single.description}
                    onChange={(e) =>
                      setSingle({ ...single, description: e.target.value })
                    }
                  />
                </div>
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

                <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulk.skipExisting}
                    onChange={(e) =>
                      setBulk({ ...bulk, skipExisting: e.target.checked })
                    }
                  />
                  Skip numbers that already exist
                </label>

                {/* Preview */}
                {hasRange && (
                  <p
                    className={`text-sm ${
                      bulkValid ? "text-zinc-400" : "text-red-400"
                    }`}
                  >
                    {bulkValid
                      ? count === 1
                        ? `Will create 1 release: ${previewTitle(start)}`
                        : `Will create ${count} releases: ${previewTitle(start)} … ${previewTitle(end)}`
                      : count > MAX_BULK
                        ? `You can create at most ${MAX_BULK} at once`
                        : '"To" must be greater than or equal to "From"'}
                  </p>
                )}
              </>
            )}

            {error && <p className="text-sm text-red-400">{error}</p>}
            {message && <p className="text-sm text-green-400">{message}</p>}

            <div className="flex justify-end gap-2 pt-2">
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
