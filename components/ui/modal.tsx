"use client";

import React, { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { display, halftone } from "@/components/ui/comic";

const noSubscription = () => () => {};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Optional heading. Adds a header bar and labels the dialog for screen readers. */
  title?: string;
  /** Opened from something that fills the screen itself, such as the comic creator: sits above it. */
  onTop?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  title,
  onTop = false,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  // Latest onClose, read through a ref: callers usually pass a new function
  // each render, and re-running the effect below would move focus off
  // whatever input the user is typing in.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Close on Escape, lock page scroll, and restore focus when closed
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  // Nothing on the server, and nothing while hydrating either: the two have to
  // match, or React rebuilds the page and drops what was already typed in it.
  const isInBrowser = useSyncExternalStore(noSubscription, () => true, () => false);
  if (!isInBrowser) return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${onTop ? "z-[80]" : "z-50"} flex items-center justify-center p-4 transition-opacity duration-200 motion-reduce:transition-none ${
        isOpen ? "visible bg-black/80 opacity-100" : "invisible opacity-0"
      }`}
      style={halftone("rgba(255,255,255,0.06)", 14)}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()} // prevent close when clicking inside modal
        className={`relative flex w-full max-w-lg md:max-w-3xl max-h-[90vh] flex-col overflow-hidden border-4 border-zinc-100 bg-zinc-900 text-zinc-100 shadow-[9px_9px_0_0_#ea580c] outline-none transition-transform duration-200 ease-out motion-reduce:transition-none ${
          isOpen ? "translate-y-0 rotate-0" : "translate-y-3 -rotate-1"
        }`}
      >
        {title && (
          <div className="flex items-center justify-between gap-4 border-b-4 border-black bg-yellow-300 py-3 pl-6 pr-16 text-black">
            <h2 id={titleId} className={`${display.className} text-3xl tracking-wide leading-none`}>
              {title}
            </h2>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={`absolute right-3 top-3 z-10 border-2 p-1 transition-transform hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 ${
            title
              ? "border-black bg-white text-black shadow-[2px_2px_0_0_#000]"
              : "border-zinc-100 bg-black text-zinc-100 shadow-[2px_2px_0_0_#ea580c]"
          }`}
        >
          <X className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
        </button>

        <div
          className={`overflow-y-auto px-6 pb-6 text-zinc-200 scrollbar-orange ${
            title ? "pt-5" : "pt-14"
          }`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
};
