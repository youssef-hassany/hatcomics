"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import { halftone } from "@/components/ui/comic";
import { Stage } from "@/lib/studio/creator/stage";
import type { Point } from "@/lib/studio/creator/types";
import ContextMenu from "./ContextMenu";
import QuickBar from "./QuickBar";
import TypingBox from "./TypingBox";

/** The page itself, with what floats over it. */
export default function StageView({ stage }: { stage: RefObject<Stage | null> }) {
  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [menu, setMenu] = useState<Point | null>(null);

  useEffect(() => {
    const s = new Stage(root.current!, paper.current!, over.current!, { menu: setMenu, notice: (text) => toast(text, { id: "stage" }) });
    stage.current = s;
    return () => {
      s.dispose();
      stage.current = null;
    };
  }, [stage]);

  return (
    <div
      ref={root}
      role="application"
      aria-label="Comic page. The Data panel lists everything on it."
      className="relative min-h-0 min-w-0 flex-1 touch-none select-none overflow-hidden bg-[#2b2b33]"
      style={halftone("rgba(255,255,255,0.06)", 16)}
    >
      <canvas ref={paper} className="absolute inset-0" />
      <canvas ref={over} className="pointer-events-none absolute inset-0" />
      <TypingBox />
      <QuickBar onMenu={setMenu} />
      {menu && <ContextMenu at={menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
