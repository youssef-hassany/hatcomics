"use client";

import { cn, display } from "@/components/ui/comic";
import { Modal } from "@/components/ui/modal";
import { keyNames } from "@/lib/studio/creator/screen";
import { SHORTCUTS } from "./useShortcuts";

export default function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal isOpen={open} onClose={onClose} title="Keyboard shortcuts" onTop>
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        {SHORTCUTS.map(([title, keys]) => (
          <section key={title}>
            <h3 className={cn(display.className, "mb-2 text-xl tracking-wide text-white")}>{title}</h3>
            <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 text-sm font-medium">
              {keys.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt>
                    <kbd className="whitespace-nowrap border-2 border-zinc-600 px-1.5 py-0.5 font-sans text-xs font-bold text-white">{keyNames(k)}</kbd>
                  </dt>
                  <dd>{keyNames(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Modal>
  );
}
