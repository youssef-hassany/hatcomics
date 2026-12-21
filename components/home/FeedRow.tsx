import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CaptionBox, cn, display, textShadows } from "@/components/ui/comic";

export type Surface = "onDark" | "onPaper" | "onOrange";

/** Horizontally scrolling feed row with a lettered heading and a "See all" link. */
export const FeedRow = ({
  icon,
  title,
  href,
  surface = "onDark",
  isEmpty = false,
  emptyText,
  children,
  rowClassName,
}: {
  icon: React.ReactNode;
  title: string;
  href?: string;
  surface?: Surface;
  isEmpty?: boolean;
  emptyText?: React.ReactNode;
  children: React.ReactNode;
  rowClassName: string;
}) => (
  <section className="[&+&]:mt-12">
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2
        className={cn(
          display.className,
          "flex items-center gap-3 text-3xl leading-none tracking-wide md:text-4xl",
          surface === "onPaper" ? "text-black" : surface === "onOrange" ? "text-white" : "text-zinc-100"
        )}
        style={{ textShadow: surface === "onOrange" ? textShadows.ink : undefined }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black bg-black text-yellow-300 [&>svg]:h-5 [&>svg]:w-5">
          {icon}
        </span>
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className={cn(
            display.className,
            "group flex shrink-0 items-center gap-1 text-xl tracking-wide transition-colors motion-reduce:transition-none",
            "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
            surface === "onPaper"
              ? "text-orange-700 hover:text-black"
              : surface === "onOrange"
                ? "text-black hover:text-white"
                : "text-orange-500 hover:text-yellow-300"
          )}
        >
          See all
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      )}
    </div>

    {isEmpty ? (
      <CaptionBox tone={surface === "onPaper" ? "yellow" : "white"} className="w-fit max-w-xl">
        {emptyText}
      </CaptionBox>
    ) : (
      // Negative margin + padding lets cards scroll edge to edge without clipping their hard shadows
      <div className={cn("-mx-6 overflow-x-auto px-6 pb-5 pt-1 scrollbar-orange", rowClassName)}>
        {children}
      </div>
    )}
  </section>
);

/*
 * Phones size the items from the screen width so the next one is always cut
 * off at the edge: that cut is what tells you the row scrolls (phones hide the
 * scrollbar). 4.5rem = the row's side padding plus one gap.
 */
export const comicRow =
  "grid grid-flow-col auto-cols-[min(8.5rem,calc((100vw-4.5rem)/2.4))] gap-4 sm:auto-cols-[9.5rem] sm:gap-5 md:auto-cols-[10.5rem]";
export const cardRow =
  "flex gap-4 [&>*]:w-[min(20rem,calc(100vw-6rem))] [&>*]:shrink-0 sm:gap-6 sm:[&>*]:w-96";

