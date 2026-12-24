import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

const MAX_RESULTS = 20;

/** Finds people by name or username (?search=) with the badges they have. Admins only. */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const search = (request.nextUrl.searchParams.get("search") ?? "").trim().replace(/^@/, "").toLowerCase();
    if (!search) return NextResponse.json({ status: "success", data: [] });

    const matches = await prisma.user.findMany({
      where: {
        isBanned: false,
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
      select: {
        id: true,
        username: true,
        fullname: true,
        photo: true,
        badges: {
          select: {
            isApplied: true,
            badgeDefinition: { select: { name: true, title: true, url: true } },
          },
        },
      },
    });
    users.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));

    return NextResponse.json({ status: "success", data: users });
  } catch (error) {
    console.error("GET /user/management error:", error);
    return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
  }
}
