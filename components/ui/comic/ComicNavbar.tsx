"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { display } from "./fonts";
import { cn } from "./utils";

/** `tag` is a small quiet label after the link text, e.g. "Demo". */
type NavLink = { href: string; label: string; tag?: string };

/** Small outlined label beside a nav link ("Demo", "Beta"). Kept quiet on purpose. */
export function NavTag({ children }: { children: ReactNode }) {
  return (
    <span className="ml-2 inline-block border border-current px-1 align-middle font-sans text-[0.65rem] font-bold uppercase leading-4 tracking-wider opacity-70">
      {children}
    </span>
  );
}

type Props = {
  logo: ReactNode;
  links: NavLink[];
  /** Right side: sign-in / user button, etc. */
  actions?: ReactNode;
};

/** Sticky top bar. The current page is highlighted automatically. */
export function ComicNavbar({ logo, links, actions }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu whenever the page changes (incl. back/forward).
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const linkClass = (href: string) =>
    cn(
      display.className,
      "border-2 px-3 py-1 text-xl tracking-wide transition-colors motion-reduce:transition-none",
      isActive(href)
        ? "bg-yellow-300 text-black border-black"
        : "text-zinc-200 border-transparent hover:text-orange-500"
    );

  return (
    <header className="sticky top-0 z-50 bg-black border-b-4 border-orange-600">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center shrink-0" onClick={() => setOpen(false)}>
          {logo}
        </Link>

        <nav className="hidden md:flex items-center gap-2" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)}>
              {l.label}
              {l.tag && <NavTag>{l.tag}</NavTag>}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">{actions}</div>

        <button
          type="button"
          className="md:hidden text-zinc-100 border-2 border-zinc-100 p-1.5"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t-4 border-black bg-zinc-900 px-6 py-4 flex flex-col gap-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={linkClass(l.href)}
              onClick={() => setOpen(false)}
            >
              {l.label}
              {l.tag && <NavTag>{l.tag}</NavTag>}
            </Link>
          ))}
          {actions && (
            // Clicks on any action (Sign in, Join...) bubble up here and close
            // the menu right away, so the tap visibly does something.
            <div className="pt-3 flex items-center gap-3" onClick={() => setOpen(false)}>
              {actions}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
