import { listComics } from "@/services/comic-list.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

/** One page of comics (?page=, 20 each) with optional search, filters and sort. */
export async function GET(req: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { status: "error", message: "User not authenticated or doesn't exist" },
      { status: 401 }
    );
  }

  const params = req.nextUrl.searchParams;
  const text = (key: string) => params.get(key) || undefined;
  const flag = (key: string) => (params.get(key) ? params.get(key) === "true" : undefined);
  const page = Number(params.get("page"));

  try {
    const { comics, ...paging } = await listComics({
      page: Number.isSafeInteger(page) && page > 0 ? page : 1,
      name: text("name"),
      character: text("character"),
      author: text("author"),
      publisher: text("publisher"),
      language: text("language"),
      isBeginnerFriendly: flag("isBeginnerFriendly"),
      isIndie: flag("isIndie"),
      longevity: text("longevity"),
      sortBy: text("sortBy"),
    });

    return NextResponse.json({ status: "success", data: comics, ...paging });
  } catch (error) {
    console.error("Error fetching comics:", error);

    return NextResponse.json(
      { status: "error", message: "Failed to fetch comics" },
      { status: 500 }
    );
  }
}
