"use client";

import { useState } from "react";
import {
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import {
  Menu,
  X,
  Home,
  Users,
  Info,
  BookOpen,
  Star,
  Newspaper,
  User,
  Trophy,
  Library,
  Coffee,
  Map,
  Bell,
  List,
  Clapperboard,
} from "lucide-react";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useGetNotificationsCount } from "@/hooks/notifications/useGetNotificationsCount";
import { ComicButton, ComicNavbar, NavTag, cn, display } from "@/components/ui/comic";

const publicLinks = [
  { href: "/#features", label: "Features" },
  { href: "/#community", label: "Community" },
  { href: "/studio", label: "Studio", tag: "Demo" },
  { href: "/about", label: "About" },
];

// Shown on the Arabic landing page (/ar)
const publicLinksAr = [
  { href: "/ar#features", label: "المميزات" },
  { href: "/ar#community", label: "المجتمع" },
  { href: "/studio", label: "Studio", tag: "تجريبي" },
  { href: "/about", label: "عن الموقع" },
];

/** Switches between the English and Arabic landing pages. */
const languageLinkClass =
  "border-2 border-zinc-600 px-2 py-0.5 text-base font-bold text-zinc-200 transition-colors hover:border-orange-500 hover:text-orange-500 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none";

const logo = (
  <span className="flex items-center gap-2">
    <Image src="/hatcomics-logo.png" width={40} height={40} className="h-10 w-10" alt="" />
    <span className={`${display.className} text-3xl tracking-wide text-zinc-100`}>HatComics</span>
  </span>
);

/** Shared look for sidebar links; active = yellow panel, like ComicNavbar. */
const navLinkClass = (active: boolean) =>
  cn(
    display.className,
    "group flex items-center justify-between gap-3 border-2 px-3 py-1.5 text-xl tracking-wide transition-colors motion-reduce:transition-none",
    "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
    active
      ? "bg-yellow-300 text-black border-black shadow-[3px_3px_0_0_#ea580c]"
      : "text-zinc-200 border-transparent hover:text-orange-500"
  );

const CountBadge = ({ count }: { count: number }) => (
  <span className="ml-auto border-2 border-black bg-orange-600 px-1.5 text-sm font-bold leading-5 text-white">
    {count > 99 ? "99+" : count}
  </span>
);

export default function Sidebar() {
  const { data: user } = useGetLoggedInUser();
  const { data: notificationsCount } = useGetNotificationsCount();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const arabic = pathname === "/ar" || pathname.startsWith("/ar/");

  if (user?.isBanned) {
    return null;
  }

  const links = [
    {
      title: "Home",
      url: "/home",
      icon: (
        <Home size={20} />
      ),
    },
    {
      title: "Comics",
      url: "/comics",
      icon: (
        <BookOpen size={20} />
      ),
    },
    {
      title: "Reviews",
      url: "/reviews",
      icon: (
        <Star size={20} />
      ),
    },
    {
      title: "Book Clubs",
      url: "/book-club",
      icon: (
        <Coffee size={20} />
      ),
    },
    {
      title: "Posts",
      url: "/posts",
      icon: (
        <Newspaper size={20} />
      ),
    },
    {
      title: "Lists",
      url: "/lists",
      icon: (
        <List size={20} />
      ),
    },
    {
      title: "Roadmaps",
      url: "/roadmaps",
      icon: (
        <Map size={20} />
      ),
    },
    {
      title: "Studio",
      tag: "Demo",
      url: "/studio",
      icon: (
        <Clapperboard size={20} />
      ),
    },
    {
      title: "Readlist",
      url: `/readlist/${user?.id}`,
      icon: (
        <Library size={20} />
      ),
    },
    {
      title: "Notifications",
      url: `/notifications`,
      icon: (
        <Bell size={20} />
      ),
      count: notificationsCount,
    },
    {
      title: "Profile",
      url: `/profile/${user?.username}`,
      icon: (
        <User size={20} />
      ),
    },
    {
      title: "Community",
      url: "/community",
      icon: (
        <Users size={20} />
      ),
    },
    {
      title: "Top Users",
      url: `/top-users`,
      icon: (
        <Trophy size={20} />
      ),
    },
    // {
    //   title: "Settings",
    //   url: `/settings`,
    //   icon: (
    //     <Settings
    //       size={20}
    //       className="group-hover:text-orange-500 transition-colors"
    //     />
    //   ),
    // },
    {
      title: "About",
      url: `/about`,
      icon: (
        <Info size={20} />
      ),
    },
  ];

  // Function to check if a link is active
  const isActive = (url: string) => {
    if (url === "/home") {
      return pathname === "/home" || pathname === "/";
    }
    // For profile links, check if pathname starts with /profile
    if (url.startsWith("/profile/")) {
      return pathname.startsWith("/profile/");
    }
    return pathname === url;
  };

  return (
    <>
      {/* Top bar for signed out visitors */}
      <SignedOut>
        {arabic ? (
          <ComicNavbar
            lang="ar"
            homeHref="/ar"
            logo={logo}
            links={publicLinksAr}
            actions={
              <>
                <Link href="/" lang="en" hrefLang="en" dir="ltr" className={languageLinkClass}>
                  English
                </Link>
                <ComicButton href="/sign-in" size="sm" variant="outline" className="ar-display">
                  تسجيل الدخول
                </ComicButton>
                <ComicButton href="/sign-up" size="sm" className="ar-display">
                  انضم مجانًا
                </ComicButton>
              </>
            }
          />
        ) : (
          <ComicNavbar
            logo={logo}
            links={publicLinks}
            actions={
              <>
                <Link href="/ar" lang="ar" hrefLang="ar" className={cn(languageLinkClass, "ar-display")}>
                  العربية
                </Link>
                <ComicButton href="/sign-in" size="sm" variant="outline">
                  Sign in
                </ComicButton>
                <ComicButton href="/sign-up" size="sm">Join free</ComicButton>
              </>
            }
          />
        )}
      </SignedOut>

      {/* Sidebar for signed in users */}
      <SignedIn>
        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? "Close menu" : "Open menu"}
          aria-expanded={sidebarOpen}
          className="fixed top-3 left-3 z-50 md:hidden border-2 border-zinc-100 bg-black p-1.5 text-zinc-100 shadow-[3px_3px_0_0_#ea580c]"
        >
          {sidebarOpen ? <X size={20} /> : <Menu size={20} />}

          {typeof notificationsCount === "number" && notificationsCount > 0 && (
            <span className="absolute -top-2.5 -right-2.5 border-2 border-black bg-orange-600 px-1.5 text-xs font-bold leading-5 text-white">
              {notificationsCount > 99 ? "99+" : notificationsCount}
            </span>
          )}
        </button>

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/70 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed left-0 top-0 h-full w-64 bg-black border-r-4 border-orange-600 z-50 transform transition-transform duration-200 ease-in-out motion-reduce:transition-none ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          } md:translate-x-0 flex flex-col`}
        >
          {/* Logo section - Fixed at top */}
          <Link
            href="/home"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-3 px-5 py-5 pl-16 md:pl-5 border-b-4 border-zinc-800 flex-shrink-0"
          >
            {logo}
          </Link>

          {/* Navigation links - Scrollable */}
          <nav className="flex-1 overflow-y-auto px-4 py-5 no-scrollbar" aria-label="Main">
            <div className="space-y-1">
              {links.map((link, idx) => {
                const active = isActive(link.url);
                return (
                  <Link
                    key={idx}
                    onClick={() => setSidebarOpen(false)}
                    href={link.url}
                    aria-current={active ? "page" : undefined}
                    className={navLinkClass(active)}
                  >
                    <span className="flex items-center gap-3">
                      {link.icon}
                      {link.title}
                      {"tag" in link && link.tag && <NavTag>{link.tag}</NavTag>}
                    </span>

                    {typeof link.count === "number" && link.count > 0 && (
                      <CountBadge count={link.count} />
                    )}
                  </Link>
                );
              })}

              {(user?.role === "owner" || user?.role === "admin") && (
                <Link
                  onClick={() => setSidebarOpen(false)}
                  href="/comic-vine"
                  aria-current={isActive("/comic-vine") ? "page" : undefined}
                  className={navLinkClass(isActive("/comic-vine"))}
                >
                  <span className="flex items-center gap-3">
                    <BookOpen size={20} />
                    Comic Vine
                  </span>
                </Link>
              )}
            </div>
          </nav>

          {/* User section - Fixed at bottom */}
          <div className="p-4 border-t-4 border-zinc-800 flex-shrink-0">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-base font-semibold text-zinc-300">
                @{user?.username}
              </span>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "w-8 h-8",
                  },
                }}
              />
            </div>
          </div>
        </aside>
      </SignedIn>
    </>
  );
}
