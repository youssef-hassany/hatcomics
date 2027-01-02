"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  Bell,
  BookOpen,
  Clapperboard,
  Home,
  Info,
  LayoutDashboard,
  Lightbulb,
  List,
  MessageSquare,
  Newspaper,
  Star,
  User,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { NavTag, cn, display } from "@/components/ui/comic";
import UserPhoto from "@/components/ui/UserPhoto";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useGetNotificationsCount } from "@/hooks/notifications/useGetNotificationsCount";
import MobileBackButton from "@/components/nav/MobileBackButton";

type BarLink = {
  href: string;
  label: string;
  Icon: LucideIcon;
  /** Other paths that belong to this section. */
  also?: string[];
  count?: number;
};

const within = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

const Count = ({ count, className }: { count: number; className?: string }) => (
  <span
    className={cn(
      "border-2 border-black bg-orange-600 px-1 text-[0.7rem] font-bold leading-4 text-white",
      className
    )}
  >
    {count > 99 ? "99+" : count}
  </span>
);

const cellClass = (active: boolean) =>
  cn(
    display.className,
    "relative flex h-14 w-full flex-col items-center justify-center gap-0.5 border-2 px-0.5 text-xs tracking-normal min-[370px]:text-sm min-[370px]:tracking-wide transition-colors motion-reduce:transition-none",
    "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
    active
      ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
      : "border-transparent text-zinc-200 hover:text-orange-500"
  );

const menuLinkClass = (active: boolean) =>
  cn(
    display.className,
    "flex w-full cursor-pointer items-center gap-3 border-2 px-3 py-2 text-xl tracking-wide transition-colors motion-reduce:transition-none",
    "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
    active
      ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
      : "border-transparent text-zinc-200 hover:text-orange-500"
  );

/**
 * Phones only (below md, where the sidebar is hidden): a bottom bar with five
 * sections and a menu button (your profile picture) that opens the rest.
 */
export default function MobileNav() {
  const pathname = usePathname();
  const { data: user } = useGetLoggedInUser();
  const { data: notificationsCount } = useGetNotificationsCount();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const unread = typeof notificationsCount === "number" ? notificationsCount : 0;
  const isAdmin = user?.role === "admin" || user?.role === "owner";

  const barLinks: BarLink[] = [
    { href: "/home", label: "Home", Icon: Home },
    { href: "/comics", label: "Comics", Icon: BookOpen, also: ["/browse", "/characters"] },
    { href: "/reviews", label: "Reviews", Icon: Star },
    { href: "/posts", label: "Posts", Icon: Newspaper, also: ["/comic-thoughts"] },
    { href: "/notifications", label: "Notifications", Icon: Bell, count: unread },
  ];

  const menuLinks: { href: string; label: string; Icon: LucideIcon; tag?: string; also?: string[] }[] = [
    { href: "/lists", label: "Lists", Icon: List, also: ["/roadmaps"] },
    { href: "/studio", label: "Studio", Icon: Clapperboard, tag: "Demo" },
    ...(user?.username
      ? [{ href: `/profile/${user.username}`, label: "Profile", Icon: User, also: ["/profile"] }]
      : []),
    { href: "/top-users", label: "Top Users", Icon: Trophy },
    { href: "/community", label: "Community", Icon: Users },
    { href: "/feedback", label: "Feedback", Icon: MessageSquare },
    { href: "/suggestions", label: "Suggestions", Icon: Lightbulb },
    ...(isAdmin
      ? [
          { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
          { href: "/comic-vine", label: "Comic Vine", Icon: BookOpen },
        ]
      : []),
    { href: "/about", label: "About", Icon: Info },
  ];
  // Main sections are where you land from the bar or menu: no back arrow there
  const isMainSection = pathname === "/" || [...barLinks, ...menuLinks].some((l) => pathname === l.href);
  const menuActive = menuLinks.some((l) => [l.href, ...(l.also ?? [])].some((b) => within(pathname, b)));

  // Close on navigation
  useEffect(() => setOpen(false), [pathname]);

  // While open: lock page scroll; Escape closes and returns focus to the button
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <MobileBackButton hidden={isMainSection} />

      {/* Backdrop: fades in, tap to close */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-30 touch-none bg-black/70 transition-opacity duration-200 motion-reduce:transition-none",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      {/* Menu: slides up from behind the bar */}
      <div
        id={menuId}
        inert={!open}
        className={cn(
          "fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 max-h-[70dvh] overflow-y-auto overscroll-contain border-t-4 border-orange-600 bg-black px-4 pb-4 pt-3",
          "transition-[translate,opacity,visibility] duration-200 ease-out motion-reduce:transition-none",
          open ? "visible translate-y-0 opacity-100" : "invisible translate-y-full opacity-0"
        )}
      >
        <nav aria-label="More" className="space-y-1">
          {menuLinks.map(({ href, label, Icon, tag, also }) => {
            const active = [href, ...(also ?? [])].some((b) => within(pathname, b));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={menuLinkClass(active)}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {label}
                {tag && <NavTag>{tag}</NavTag>}
              </Link>
            );
          })}
        </nav>

        {/* Account: the Clerk avatar (manage account, sign out) */}
        <div className="mt-3 flex items-center justify-between gap-3 border-t-2 border-zinc-800 px-3 pt-4">
          <div className="min-w-0">
            {user?.fullname && (
              <p className={`${display.className} truncate text-xl tracking-wide text-zinc-100`}>
                {user.fullname}
              </p>
            )}
            {user?.username && (
              <p className="truncate text-sm font-semibold text-zinc-400">@{user.username}</p>
            )}
          </div>
          <UserButton appearance={{ elements: { avatarBox: "w-10 h-10" } }} />
        </div>
      </div>

      {/* The bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 border-t-4 border-orange-600 bg-black pb-[env(safe-area-inset-bottom)]"
      >
        {/* Notifications gets a wider slot so its full label fits */}
        <ul className="grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)_minmax(0,1fr)] gap-1 px-1.5 py-2">
          {barLinks.map(({ href, label, Icon, also, count }) => {
            const active = [href, ...(also ?? [])].some((b) => within(pathname, b));
            return (
              <li key={href} className="min-w-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={count ? `${label}, ${count} unread` : undefined}
                  className={cellClass(active)}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="max-w-full truncate">{label}</span>
                  {!!count && <Count count={count} className="absolute right-0.5 top-0.5" />}
                </Link>
              </li>
            );
          })}

          {/* Menu toggle: your profile picture */}
          <li className="min-w-0">
            <button
              ref={buttonRef}
              type="button"
              aria-label="Menu"
              aria-expanded={open}
              aria-controls={menuId}
              onClick={() => setOpen((v) => !v)}
              className={cn(cellClass(open || menuActive), "cursor-pointer")}
            >
              <UserPhoto
                photo={user?.photo}
                alt=""
                className="h-6 w-6 shrink-0 rounded-full border-2 border-current object-cover"
              />
              <span className="max-w-full truncate">Menu</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
