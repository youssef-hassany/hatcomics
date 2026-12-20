import React from "react";
import type { AvatarFrameName } from "@/lib/avatar-frames";
import AdamWarlockFrame from "./AdamWarlockFrame";
import DaredevilFrame from "./DaredevilFrame";
import DoctorDoomFrame from "./DoctorDoomFrame";

/** Artwork for every frame in lib/avatar-frames.ts. */
const frames: Record<AvatarFrameName, React.ComponentType> = {
  "doctor-doom": DoctorDoomFrame,
  "adam-warlock": AdamWarlockFrame,
  daredevil: DaredevilFrame,
};

interface Props {
  frame: AvatarFrameName | null;
  /** The round avatar image. The frame scales with it. */
  children: React.ReactNode;
}

/**
 * Wraps a round avatar in a frame. The artwork overhangs the avatar by a quarter
 * of its size on each side without taking up layout space.
 */
export const AvatarFrame = ({ frame, children }: Props) => {
  if (!frame) return <>{children}</>;
  const Artwork = frames[frame];

  return (
    <span className="relative isolate block h-fit w-fit shrink-0">
      {children}
      <span aria-hidden="true" className="pointer-events-none @container absolute -inset-1/4 block">
        <Artwork />
      </span>
    </span>
  );
};
