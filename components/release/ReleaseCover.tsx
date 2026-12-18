"use client";

import { useEffect, useRef, useState } from "react";
import { display, halftone } from "@/components/ui/comic";
import { releaseLabel } from "@/lib/release";

/*
 * A release's cover, filling its (aspect-ratio) frame. Without a cover of its
 * own, or when the image fails to load, it falls back to:
 *   1. the comic's cover, dimmed, with the release label on a sticker, so it's
 *      clearly not this issue's own cover;
 *   2. a halftone panel with the label, when the comic has no cover either.
 */

type Props = {
  release: {
    title: string;
    releaseType: string;
    issueNumber?: string | null;
    volumeNumber?: string | null;
    coverImage?: string | null;
  };
  comicImage?: string | null;
  /** Bigger label for large covers (release page, panel). */
  size?: "sm" | "lg";
  lazy?: boolean;
};

export default function ReleaseCover({ release, comicImage, size = "sm", lazy = true }: Props) {
  const [ownFailed, setOwnFailed] = useState(false);
  const [comicFailed, setComicFailed] = useState(false);
  const label = releaseLabel(release);
  const ownRef = useRef<HTMLImageElement>(null);
  const comicRef = useRef<HTMLImageElement>(null);

  // An image that failed before hydration never reaches onError; catch it here
  useEffect(() => {
    const broken = (img: HTMLImageElement | null) => !!img && img.complete && img.naturalWidth === 0;
    if (broken(ownRef.current)) setOwnFailed(true);
    if (broken(comicRef.current)) setComicFailed(true);
  }, [release.coverImage, comicImage, ownFailed]); // ownFailed: the comic image mounts next

  // Its own cover
  if (release.coverImage && !ownFailed) {
    return (
      <img
        ref={ownRef}
        src={release.coverImage}
        alt={release.title}
        loading={lazy ? "lazy" : undefined}
        onError={() => setOwnFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  const sticker = (
    <span
      className={`${display.className} border-2 border-black bg-yellow-300 px-2 leading-tight tracking-wide text-black shadow-[3px_3px_0_0_#000] ${
        size === "lg" ? "text-3xl" : "text-xl"
      }`}
    >
      {label}
    </span>
  );

  // The comic's cover, marked with the release label
  if (comicImage && !comicFailed) {
    return (
      <div className="relative h-full w-full">
        <img
          ref={comicRef}
          src={comicImage}
          alt=""
          loading={lazy ? "lazy" : undefined}
          onError={() => setComicFailed(true)}
          className="h-full w-full object-cover brightness-[0.45] grayscale-[35%]"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
          {sticker}
          <span className="sr-only">{release.title}, no cover of its own</span>
        </div>
      </div>
    );
  }

  // Nothing to show: halftone panel with the label
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-800 p-2 text-center"
      style={halftone("rgba(234,88,12,0.35)", 10)}
      role="img"
      aria-label={`${release.title}, no cover`}
    >
      {sticker}
    </div>
  );
}
