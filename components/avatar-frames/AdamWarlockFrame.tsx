import React from "react";

// Same 240×240 board as DoctorDoomFrame: the avatar is the r=80 circle in the middle.
const detail = "hidden @min-[96px]:block";

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`;

// The gem's four faces, lit one after another.
const facets = [
  { d: "M120 32 L120 46 L110 46 Z", delay: "" },
  { d: "M120 32 L130 46 L120 46 Z", delay: "[animation-delay:150ms]" },
  { d: "M130 46 L120 62 L120 46 Z", delay: "[animation-delay:300ms]" },
  { d: "M120 62 L110 46 L120 46 Z", delay: "[animation-delay:450ms]" },
];

/** Adam Warlock: golden hair and the Soul Gem above, his high-collared cosmic cape below. */
const AdamWarlockFrame = () => (
  <svg viewBox="0 0 240 240" className="block h-full w-full" strokeLinejoin="round" strokeLinecap="round">
    {/* Cape and high collar, drawn once and mirrored */}
    {["", "matrix(-1 0 0 1 240 0)"].map((transform) => (
      <g key={transform} transform={transform || undefined}>
        <path
          className="fill-red-600 stroke-black stroke-[6]"
          d="M5 62 C6 124 10 170 32 200 C52 226 88 235 121 235 V202 A82 82 0 0 1 41.600 96 C28 92 14 80 5 62 Z"
        />
        {/* Starry lining */}
        <path
          className="fill-indigo-950 stroke-yellow-400 stroke-[4]"
          d="M14 86 C22 98 32 104 40 106 A82 82 0 0 0 56 170 C32 158 16 128 14 86 Z"
        />
        <g className={`${detail} fill-yellow-100`}>
          <path d={star(23, 108, 5)} />
          <path d={star(29, 134, 4)} />
          <circle cx="32" cy="117" r="1.500" />
          <circle cx="38" cy="148" r="1.800" />
          <circle cx="22" cy="122" r="1.200" />
        </g>
        <path
          className={`${detail} fill-none stroke-red-900 stroke-[4]`}
          d="M46 202 C54 206 62 206 70 204 M66 220 C76 220 84 217 92 212"
        />
      </g>
    ))}

    {/* Gold ring */}
    <circle cx="120" cy="120" r="82" className="fill-none stroke-black stroke-[20]" />
    <circle cx="120" cy="120" r="82" className="fill-none stroke-yellow-500 stroke-[11]" />
    <path className="fill-none stroke-yellow-200 stroke-[4]" d="M38 126 A82 82 0 0 0 62 178" />
    <path className="fill-none stroke-amber-700 stroke-[5]" d="M202 126 A82 82 0 0 1 178 178" />

    {/* Swept-back golden hair over the top of the ring */}
    <path
      className="fill-yellow-400 stroke-black stroke-[5]"
      d="M42 106 C28 88 26 62 40 42 C40 52 43 56 48 54 C52 34 70 17 96 11 C90 18 91 23 97 23 C112 7 138 2 160 10 C151 13 149 18 153 22 C174 24 191 38 196 56 C200 55 202 50 201 43 C214 62 212 88 198 106 C194 84 180 66 160 56 C162 62 160 66 156 68 C148 56 134 50 120 50 C106 50 92 56 84 68 C80 66 78 62 80 56 C60 66 46 84 42 106 Z"
    />
    <path
      className={`${detail} fill-none stroke-amber-600 stroke-[4]`}
      d="M46 82 C50 62 66 44 88 36 M60 54 C70 40 84 30 100 28 M194 82 C190 62 174 44 152 36 M180 54 C170 40 160 32 146 28"
    />
    <path
      className={`${detail} fill-none stroke-yellow-100 stroke-[4]`}
      d="M54 68 C60 54 72 44 84 40 M108 20 C120 13 132 11 142 12"
    />

    {/* Soul Gem in its gold setting: a pulsing glow, light running over the facets, and sparkles */}
    <path
      className="animate-gem-glow fill-emerald-300 opacity-60 motion-reduce:animate-none"
      d="M120 6 L150 46 L120 88 L90 46 Z"
    />
    <path className="fill-yellow-500 stroke-black stroke-[5]" d="M120 20 L140 46 L120 74 L100 46 Z" />
    <path className="fill-emerald-500 stroke-black stroke-[3]" d="M120 30 L132 46 L120 64 L108 46 Z" />
    <path className={`${detail} fill-emerald-300`} d="M120 32 L120 46 L110 46 Z" />
    <path className={`${detail} fill-emerald-800`} d="M120 62 L120 46 L130 46 Z" />
    {facets.map(({ d, delay }) => (
      <path
        key={d}
        d={d}
        className={`animate-gem-facet fill-white opacity-0 motion-reduce:animate-none ${delay}`}
      />
    ))}
    <path
      className="animate-gem-sparkle fill-white stroke-emerald-900 stroke-1 [transform-box:fill-box] origin-center motion-reduce:animate-none"
      d={star(133, 31, 13)}
    />
    <path
      className={`${detail} animate-gem-sparkle fill-white stroke-emerald-900 stroke-1 [transform-box:fill-box] origin-center [animation-delay:-1.3s] motion-reduce:animate-none`}
      d={star(106, 59, 9)}
    />

    {/* Cape clasp */}
    <circle cx="120" cy="215" r="18" className="fill-yellow-400 stroke-black stroke-[5]" />
    <circle cx="120" cy="215" r="9" className="fill-red-700 stroke-black stroke-[3]" />
    <path className={`${detail} fill-none stroke-yellow-100 stroke-[3]`} d="M107 212 A13 13 0 0 1 115 203" />
  </svg>
);

export default AdamWarlockFrame;
