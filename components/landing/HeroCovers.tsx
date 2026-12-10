"use client";

import { useState } from "react";
import Image from "next/image";
import { CaptionBox, Starburst } from "@/components/ui/comic";

const covers = [
  { src: "/ultimate-spider-man.webp", alt: "Ultimate Spider-Man cover", pos: ["translate-x-2 rotate-3 z-30", "-translate-x-24 -rotate-12 z-10"] },
  { src: "/batman-year-one.jpg", alt: "Batman: Year One cover", pos: ["z-20", "z-30"] },
  { src: "/spawn.jpg", alt: "Spawn cover", pos: ["-translate-x-2 -rotate-3 z-10", "translate-x-24 rotate-12 z-10"] },
];

/** The hero's stack of covers that fans out on hover or tap. */
const HeroCovers = () => {
  const [fanned, setFanned] = useState(false);

  return (
    <div
      className="relative flex h-96 cursor-pointer items-center justify-center"
      onMouseEnter={() => setFanned(true)}
      onMouseLeave={() => setFanned(false)}
      onClick={() => setFanned((v) => !v)}
    >
      {covers.map((c) => (
        <div
          key={c.src}
          className={`absolute h-60 w-40 border-[3px] border-zinc-100 bg-zinc-100 shadow-[6px_6px_0_0_#ea580c] transition-all duration-500 ease-out motion-reduce:transition-none ${c.pos[fanned ? 1 : 0]}`}
        >
          <Image src={c.src} alt={c.alt} width={160} height={240} className="h-full w-full object-cover" priority />
        </div>
      ))}
      <Starburst className="absolute -top-2 right-2 z-40 sm:right-10">
        Free<br />to join!
      </Starburst>
      <CaptionBox tone="ink" size="sm" className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
        Hover or tap the covers
      </CaptionBox>
    </div>
  );
};

export default HeroCovers;
