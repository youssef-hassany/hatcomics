"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/components/ui/comic";

const STACK_KEY = "hc-nav-stack";

/** Where "back" goes when there is no earlier screen in this session (e.g. opened from a shared link). */
const parentOf = (pathname: string): string => {
  const [first] = pathname.split("/").filter(Boolean);
  switch (first) {
    case "roadmaps":
      return pathname.startsWith("/roadmaps/") ? "/lists?tab=roadmaps" : "/lists";
    case "comic-thoughts":
      return "/posts";
    case "characters":
    case "browse":
      return "/comics";
    case "profile":
    case "readlist":
    case "badges":
      return "/top-users";
    case "comics":
    case "reviews":
    case "posts":
    case "lists": {
      // One level up: /comics/1/comic-thoughts → /comics/1, /posts/1 → /posts
      const parts = pathname.split("/").filter(Boolean);
      if (first === "comics" && parts[2] === "releases") return `/comics/${parts[1]}`;
      return "/" + parts.slice(0, Math.max(1, parts.length - 1)).join("/");
    }
    default:
      return "/home";
  }
};

const readStack = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(STACK_KEY) ?? "[]");
  } catch {
    return [];
  }
};

/**
 * Phones only: a back arrow in the top-left corner of every screen that isn't
 * a main section. Installed as an app there is no browser back button, so this
 * is the way out. It goes to the previous screen, or to the parent section
 * when the screen was opened directly.
 */
export default function MobileBackButton({ hidden }: { hidden: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [canGoBack, setCanGoBack] = useState(false);

  // Keep a stack of screens visited in this tab, so we know if back stays in the app
  useEffect(() => {
    const stack = readStack();
    if (stack.at(-1) === pathname) {
      // Reload: nothing changed
    } else if (stack.at(-2) === pathname) {
      stack.pop(); // went back
    } else {
      stack.push(pathname);
    }
    const trimmed = stack.slice(-50);
    sessionStorage.setItem(STACK_KEY, JSON.stringify(trimmed));
    setCanGoBack(trimmed.length > 1);
  }, [pathname]);

  if (hidden) return null;

  const goBack = () => {
    if (canGoBack) router.back();
    else router.push(parentOf(pathname));
  };

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      className={cn(
        "fixed left-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-20 flex h-10 w-10 cursor-pointer items-center justify-center",
        "border-[3px] border-black bg-zinc-100 text-black shadow-[3px_3px_0_0_#ea580c]",
        "active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0_0_#ea580c]",
        "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
      )}
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
