import React from "react";

// Same 240×240 board as the other frames: the avatar is the r=80 circle in the middle.
const detail = "hidden @min-[96px]:block";

// One end of a billy club, sticking out from behind the cowl. The two clubs
// cross behind the head, so only their four ends show, at the diagonals.
const ClubEnd = ({ angle }: { angle: number }) => (
  <g transform={`rotate(${angle} 120 120)`}>
    <rect x="114" y="-36" width="12" height="62" rx="6" className="fill-red-700 stroke-black stroke-[4]" />
    <rect x="114" y="-36" width="12" height="9" rx="4" className="fill-zinc-300 stroke-black stroke-[3]" />
    <path className={`${detail} fill-none stroke-red-400 stroke-2`} d="M117.500 -22 V18" />
  </g>
);

// A small curved horn on the forehead; mirrored for the other side.
const horn = "M90 29 C88 20 84 12 76 4 C90 8 102 16 108 25 Z";

const DD = "M101 197 V229 H109 A16 16 0 0 0 109 197 Z M114 197 V229 H122 A16 16 0 0 0 122 197 Z";

/** Daredevil: crimson cowl with small horns, billy clubs crossed behind it, and the DD emblem. */
const DaredevilFrame = () => (
  <svg viewBox="0 0 240 240" className="block h-full w-full" strokeLinejoin="round" strokeLinecap="round">
    {[-45, 45, 135, 225].map((angle) => (
      <ClubEnd key={angle} angle={angle} />
    ))}

    {/* Radar sense: rings ripple out from his head and fade */}
    {["", "[animation-delay:-1.200s]"].map((delay) => (
      <circle
        key={delay}
        cx="120"
        cy="120"
        r="100"
        className={`animate-radar-ripple fill-none stroke-red-500 stroke-2 opacity-0 [transform-box:view-box] origin-[120px_120px] motion-reduce:hidden ${delay}`}
      />
    ))}

    {/* Cowl */}
    <path
      fillRule="evenodd"
      className="fill-red-700 stroke-black stroke-[6]"
      d="M120 22 A98 98 0 1 1 119.900 22 Z M120 40 A80 80 0 1 0 120.100 40 Z"
    />
    <path className={`${detail} fill-red-900`} d="M188 50 A98 98 0 0 1 170 204 L164 188 A82 82 0 0 0 180 64 Z" />
    <path className={`${detail} fill-none stroke-red-500 stroke-[3]`} d="M34 150 A90 90 0 0 1 64 54" />
    {/* Stitched seams */}
    <g className={`${detail} fill-none stroke-red-950 stroke-2 [stroke-dasharray:4_4]`}>
      <path d="M30 120 A90 90 0 0 1 210 120" />
      <path d="M120 24 V38" />
    </g>

    {/* Horns, sitting on the rim of the cowl */}
    {["", "matrix(-1 0 0 1 240 0)"].map((transform) => (
      <g key={transform} transform={transform || undefined}>
        <path className="fill-red-700 stroke-black stroke-[4]" d={horn} />
        <path className={`${detail} fill-none stroke-red-400 stroke-2`} d="M83 9 C90 13 96 18 100 24" />
      </g>
    ))}

    {/* Inner rim */}
    <circle cx="120" cy="120" r="81" className="fill-none stroke-black stroke-[8]" />
    <circle cx="120" cy="120" r="81" className="fill-none stroke-red-950 stroke-[3]" />

    {/* DD emblem */}
    <circle cx="120" cy="213" r="27" className="fill-red-950 stroke-black stroke-[5]" />
    <path className="fill-none stroke-black stroke-[8]" d={DD} />
    <path className="fill-none stroke-red-500 stroke-[3.500]" d={DD} />
  </svg>
);

export default DaredevilFrame;
