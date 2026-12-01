"use client";

import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Optional heading. Adds a header bar and labels the dialog for screen readers. */
  title?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  children,
  title,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape, lock page scroll, and restore focus when closed
  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose]);

  if (typeof window === "undefined") return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-all duration-200 motion-reduce:transition-none ${
        isOpen
          ? "visible bg-black/70 opacity-100 backdrop-blur-sm"
          : "invisible bg-transparent opacity-0 backdrop-blur-none"
      }`}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()} // prevent close when clicking inside modal
        className={`relative flex w-full max-w-lg md:max-w-3xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-zinc-700/60 bg-zinc-900 shadow-2xl shadow-black/50 outline-none ring-1 ring-white/5 transition-all duration-200 ease-out motion-reduce:transition-none ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-3 scale-95 opacity-0"
        }`}
      >
        {title && (
          <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-6 py-4">
            <h2
              id={titleId}
              className="text-lg font-semibold tracking-tight text-zinc-100"
            >
              {title}
            </h2>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <div
          className={`overflow-y-auto px-6 pb-6 text-zinc-300 [scrollbar-color:theme(colors.zinc.700)_transparent] [scrollbar-width:thin] ${
            title ? "pt-5" : "pt-12"
          }`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
};
