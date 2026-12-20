import React from "react";

// Drawn on a 240×240 board: the avatar is the r=80 circle in the middle, so the
// board is 1.5× the avatar (see AvatarFrame). Fine detail only shows once the
// frame is at least 96px wide, so feed-sized avatars stay readable.
const detail = "hidden @min-[96px]:block";

/** Doctor Doom: his green hood over a riveted steel ring, with the iron mask below. */
const DoctorDoomFrame = () => (
  <svg viewBox="0 0 240 240" className="block h-full w-full" strokeLinejoin="round" strokeLinecap="round">
    {/* Cape and hood, with a hole where the avatar sits */}
    <path
      fillRule="evenodd"
      className="fill-green-800 stroke-black stroke-[6]"
      d="M120 4 C140 12 176 30 196 66 C212 96 212 128 214 156 C216 184 224 206 234 226 C206 236 176 234 154 222 L120 206 L86 222 C64 234 34 236 6 226 C16 206 24 184 26 156 C28 128 28 96 44 66 C64 30 100 12 120 4 Z M120 42 A78 78 0 1 0 120 198 A78 78 0 1 0 120 42 Z"
    />
    {/* Shadow side and folds */}
    <g className={detail}>
      <path
        className="fill-green-950"
        d="M120 8 C140 16 172 34 192 68 C208 98 208 130 210 158 C212 184 220 206 229 223 C218 226 208 228 198 228 C198 200 206 168 198 130 C192 92 164 44 120 28 Z"
      />
      <path
        className="fill-none stroke-green-950 stroke-[4]"
        d="M40 218 C44 200 40 186 42 170 M62 222 C62 212 58 206 56 204 M34 120 C36 100 44 84 54 70"
      />
      <path
        className="fill-none stroke-green-500 stroke-[4]"
        d="M44 84 C58 52 84 32 108 20 M24 208 C30 192 33 176 34 158"
      />
    </g>

    {/* Steel ring */}
    <circle cx="120" cy="120" r="82" className="fill-none stroke-black stroke-[20]" />
    <circle cx="120" cy="120" r="82" className="fill-none stroke-zinc-400 stroke-[11]" />
    <path className="fill-none stroke-zinc-100 stroke-[4]" d="M40 136 A82 82 0 0 1 84 46" />
    <path className="fill-none stroke-zinc-600 stroke-[5]" d="M201 112 A82 82 0 0 1 170 185" />

    {/* Front edge of the hood, over the top of the ring */}
    <path
      className="fill-green-600 stroke-black stroke-[5]"
      d="M120 16 C154 30 184 58 194 98 C178 70 150 54 120 47 C90 54 62 70 46 98 C56 58 86 30 120 16 Z"
    />
    <path className={`${detail} fill-none stroke-green-400 stroke-[3]`} d="M64 68 C78 48 98 34 118 25" />

    {/* Rivets */}
    <g className={`${detail} fill-zinc-200 stroke-black stroke-2`}>
      <circle cx="38" cy="120" r="4" />
      <circle cx="202" cy="120" r="4" />
      <circle cx="45" cy="153" r="4" />
      <circle cx="195" cy="153" r="4" />
    </g>

    {/* Gold chain and cape clasps */}
    <path className="fill-none stroke-black stroke-[11]" d="M60 190 Q88 222 120 222 Q152 222 180 190" />
    <path
      className="fill-none stroke-yellow-400 stroke-[5] @min-[96px]:[stroke-dasharray:7_6]"
      d="M60 190 Q88 222 120 222 Q152 222 180 190"
    />
    {[58, 182].map((cx) => (
      <g key={cx}>
        <circle cx={cx} cy="188" r="15" className="fill-yellow-400 stroke-black stroke-[5]" />
        <circle cx={cx} cy="188" r="7" className={`${detail} fill-yellow-600 stroke-black stroke-2`} />
        <path d={`M${cx - 9} 184 A10 10 0 0 1 ${cx - 2} 178`} className={`${detail} fill-none stroke-yellow-100 stroke-[3]`} />
      </g>
    ))}

    {/* Iron mask: squared faceplate, brow ridge, narrow eye slits, speaking grille */}
    <path
      className="fill-zinc-300 stroke-black stroke-[5]"
      d="M120 170 C138 170 149 177 150 190 L150 216 L142 231 L130 237 H110 L98 231 L90 216 L90 190 C91 177 102 170 120 170 Z"
    />
    <path
      className={`${detail} fill-zinc-500`}
      d="M137 175 C144 179 147.500 183 147.500 190 V215 L140 229 L130 234.500 H126 L137 224 L141 194 Z"
    />
    <path className="fill-black" d="M94 190 L116 194 H124 L146 190 V203 L126 206 H114 L94 203 Z" />
    <path className="fill-zinc-300" d="M117 193 H123 L126 212 H114 Z" />
    <path className="fill-lime-400" d="M99 195 L112 198 V202 L99 200 Z M141 195 L128 198 V202 L141 200 Z" />
    <path className={`${detail} fill-none stroke-black stroke-2`} d="M117 205 L114 212 H126 L123 205 M98 184 Q120 191 142 184" />
    <path className="fill-black" d="M106 218 H134 V227 H106 Z" />
    <path className={`${detail} fill-none stroke-zinc-400 stroke-2`} d="M107 222.500 H133" />
    <g className={`${detail} fill-black`}>
      <circle cx="97" cy="212" r="1.800" />
      <circle cx="143" cy="212" r="1.800" />
      <circle cx="108" cy="177" r="1.800" />
      <circle cx="132" cy="177" r="1.800" />
    </g>
  </svg>
);

export default DoctorDoomFrame;
