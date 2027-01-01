import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const MAX_RESULTS = 20;

const personSelect = {
  id: true,
  username: true,
  fullname: true,
  photo: true,
  role: true,
  isBanned: true,
  badges: {
    select: {
      isApplied: true,
      badgeDefinition: { select: { name: true, title: true, url: true } },
    },
  },
} satisfies Prisma.UserSelect;

/**
 * Finds people by name or username (?search=) with the badges they have. Admins only.
 * Banned people are left out unless ?banned=include.
 * Two lists need no search: ?banned=only is everyone banned, ?role=any everyone with a role besides "user".
 */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const banned = request.nextUrl.searchParams.get("banned");
    if (banned === "only") {
      const users = await prisma.user.findMany({
        where: { isBanned: true },
        select: personSelect,
        // There's no ban date; the ban is normally the last change to the row, so this is roughly newest first
        orderBy: { updatedAt: "desc" },
      });
      return NextResponse.json({ status: "success", data: users });
    }

    if (request.nextUrl.searchParams.get("role") === "any") {
      const users = await prisma.user.findMany({
        where: { role: { not: "user" } },
        select: personSelect,
        orderBy: [{ role: "asc" }, { username: "asc" }], // owner first, then admins (the enum's order)
      });
      return NextResponse.json({ status: "success", data: users });
    }

    const search = (request.nextUrl.searchParams.get("search") ?? "").trim().replace(/^@/, "").toLowerCase();
    if (!search) return NextResponse.json({ status: "success", data: [] });

    const matches = await prisma.user.findMany({
      where: {
        ...(banned === "include" ? {} : { isBanned: false }),
        OR: [
          { username: { contains: search, mode: "insensitive" } },
          { fullname: { contains: search, mode: "insensitive" } },
        ],
      },
      select: { id: true, username: true, fullname: true },
      orderBy: { username: "asc" },
    });

    // Closest first, so a short username isn't cut off by longer ones containing it
    const score = ({ username, fullname }: (typeof matches)[number]) => {
      const names = [username.toLowerCase(), fullname.toLowerCase()];
      if (names.includes(search)) return 0;
      return names.some((name) => name.startsWith(search)) ? 1 : 2;
    };
    const ids = matches
      .sort((a, b) => score(a) - score(b))
      .slice(0, MAX_RESULTS)
      .map(({ id }) => id);

    const users = await prisma.user.findMany({
      where: { id: { in: ids } },
      select: personSelect,
    });
    users.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

    return NextResponse.json({ status: "success", data: users });
  } catch (error) {
    console.error("GET /user/management error:", error);
    return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
  }
}
