"use client";

import React, { useState } from "react";

export const PLACEHOLDER_PHOTO = "/placeholder-avatar.png";

/**
 * Picks the photo to show: the user's own, or `fallback` when they have none or
 * theirs fails to load (saved Clerk links can go dead). A new photo is tried again.
 */
export function usePhotoFallback(photo: string | null | undefined, fallback = PLACEHOLDER_PHOTO) {
  const [failed, setFailed] = useState<string | null>(null);
  const src = photo && photo !== failed ? photo : fallback;
  const onError = () => {
    if (photo && src === photo) setFailed(photo);
  };
  return { src, onError };
}

type Props = Omit<React.ComponentProps<"img">, "src" | "onError" | "ref"> & {
  photo: string | null | undefined;
  /** Shown when there's no photo or it can't be loaded. */
  fallback?: string;
};

/** A plain <img> of a user's photo that never shows the browser's broken-image icon. */
const UserPhoto = ({ photo, fallback, alt = "", ...props }: Props) => {
  const { src, onError } = usePhotoFallback(photo, fallback);
  return (
    <img
      {...props}
      // Server-rendered images can fail before React is listening for the error.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) onError();
      }}
      src={src}
      alt={alt}
      onError={onError}
    />
  );
};

export default UserPhoto;
