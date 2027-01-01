import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Whether this request would change something through the API. Turning push off stays
 * open to everyone, so a banned account can still stop its notifications.
 */
const changesData = ({ method, nextUrl: { pathname } }: NextRequest) =>
  pathname.startsWith("/api/") &&
  !["GET", "HEAD", "OPTIONS"].includes(method) &&
  !(method === "DELETE" && pathname === "/api/push/subscribe");

export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const { pathname } = req.nextUrl;

  // Banned accounts can't change anything. Checked here so every API route is covered,
  // and before the bot check below, which anyone can pass by faking a user agent.
  if (userId && changesData(req)) {
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { isBanned: true },
    });
    if (user?.isBanned) {
      return NextResponse.json(
        { status: "error", message: "Your account is banned." },
        { status: 403 }
      );
    }
  }

  // Allow AdSense bots
  const userAgent = req.headers.get("user-agent") || "";
  const isAdSenseBot =
    userAgent.includes("Mediapartners-Google") ||
    userAgent.includes("AdsBot-Google");

  if (isAdSenseBot) {
    return NextResponse.next();
  }

  // Define your protected routes
  const protectedRoutes = [
    "/stats",
    "/profile",
    "/settings",
    "/home",
    "/comics", // This will protect /comics but not /comics/[id]
    "/posts", // This will protect /posts but not /posts/[id]
    "/roadmaps",
    "/reviews",
    "/comic-thoughts",
  ];

  // Define public routes that should be accessible without authentication
  const publicRoutes = ["/", "/sign-in", "/sign-up", "/about"];

  // Check if the current path is a public route
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route || pathname.startsWith(route)
  );

  // Check if it's a specific post or comic (public)
  const isSpecificPost = /^\/posts\/[^\/]+$/.test(pathname);
  const isSpecificComic = /^\/comics\/[^\/]+$/.test(pathname);
  const isSpecificReview = /^\/reviews\/[^\/]+$/.test(pathname);
  const isSpecificRoadmap = /^\/roadmaps\/[^\/]+$/.test(pathname);
  const isSpecificThought = /^\/comic-thoughts\/[^\/]+$/.test(pathname);

  // Reading stats are made to be shared, and link previews are fetched signed out
  const isReadingStats = /^\/profile\/[^\/]+\/stats$/.test(pathname);

  // Check if the current path is a protected route
  const isProtectedRoute = protectedRoutes.some((route) => {
    if (route === "/posts" || route === "/comics") {
      // Only protect the exact route, not sub-routes
      return pathname === route;
    }
    return pathname.startsWith(route);
  });

  // If user is not logged in and trying to access a protected route
  // BUT allow specific posts and comics even without login
  if (
    !userId &&
    isProtectedRoute &&
    !isSpecificPost &&
    !isSpecificComic &&
    !isSpecificReview &&
    !isSpecificRoadmap &&
    !isSpecificThought &&
    !isReadingStats
  ) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // If user is logged in and on root page, redirect to /home
  if (userId && pathname === "/") {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  // Optional: If user is logged in and trying to access sign-in/sign-up pages
  if (userId && (pathname === "/sign-in" || pathname === "/sign-up")) {
    return NextResponse.redirect(new URL("/home", req.url));
  }

  // Allow the request to proceed
  return NextResponse.next();
});

export const config = {
  runtime: "nodejs", // Prisma needs Node
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
