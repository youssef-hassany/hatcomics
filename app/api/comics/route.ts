import { prisma } from "@/lib/db";
import { searchComics, textMatches } from "@/lib/comic-search";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { status: "error", message: "User not authenticated or doesn't exist" },
      { status: 401 }
    );
  }

  // Get query parameters from the URL
  const searchParams = req.nextUrl.searchParams;
  const character = searchParams.get("character");
  const publisher = searchParams.get("publisher");
  const author = searchParams.get("author");
  const name = searchParams.get("name");
  const language = searchParams.get("language");
  const isBeginnerFriendlyParam = searchParams.get("isBeginnerFriendly");
  const isIndieParam = searchParams.get("isIndie");
  const sortBy = searchParams.get("sortBy") as
    | "A-Z"
    | "Z-A"
    | "rating"
    | "relevance"
    | "none"
    | null;
  const longevity = searchParams.get("longevity") as
    | "short"
    | "medium"
    | "long"
    | null;

  // Convert string parameters to boolean if present
  const isBeginnerFriendly = isBeginnerFriendlyParam
    ? isBeginnerFriendlyParam === "true"
    : undefined;

  const isIndie = isIndieParam ? isIndieParam === "true" : undefined;

  try {
    const whereClause: any = {};

    if (publisher) {
      whereClause.publisher = {
        contains: publisher,
        mode: "insensitive",
      };
    }

    if (isBeginnerFriendly !== undefined) {
      whereClause.isBeginnerFriendly = isBeginnerFriendly;
    }

    if (isIndie !== undefined) {
      whereClause.isIndie = isIndie;
    }

    // Filter by language of reading links
    if (language) {
      whereClause.readingLinksData = {
        some: {
          language: language,
        },
      };
    }

    if (longevity) {
      switch (longevity) {
        case "short":
          whereClause.numberOfIssues = {
            gte: 1,
            lte: 12,
          };
          break;
        case "medium":
          whereClause.numberOfIssues = {
            gte: 13,
            lte: 30,
          };
          break;
        case "long":
          whereClause.numberOfIssues = {
            gt: 30,
          };
          break;
      }
    }

    // Determine the order by clause based on sortBy parameter
    let orderBy: any = { createdAt: "desc" }; // default ordering

    if (sortBy) {
      switch (sortBy) {
        case "A-Z":
          orderBy = { name: "asc" };
          break;
        case "Z-A":
          orderBy = { name: "desc" };
          break;
        case "rating":
          orderBy = [
            { averageRating: { sort: "desc", nulls: "last" } },
            { totalReviews: "desc" },
          ];
          break;
        case "relevance":
        case "none":
        default:
          orderBy = { createdAt: "desc" };
          break;
      }
    }

    let comics = await prisma.comic.findMany({
      where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
      orderBy,
    });

    // Filter by character if specified (for partial matching)
    if (character) {
      comics = comics.filter((comic) =>
        comic.characters.some((char) => textMatches(char, character))
      );
    }

    // Filter by author if specified (for partial matching)
    if (author) {
      comics = comics.filter((comic) =>
        comic.authors.some((name) => textMatches(name, author))
      );
    }

    // Search by title or character. Postgres can't ignore spacing ("ironman"
    // for "Iron Man") without an extension, so this runs in memory too.
    if (name?.trim()) {
      const hasChosenSort = sortBy === "A-Z" || sortBy === "Z-A" || sortBy === "rating";
      comics = searchComics(comics, name, { keepOrder: hasChosenSort });
    }

    return NextResponse.json(
      {
        status: "success",
        data: comics,
        searchInfo: name
          ? {
              searchTerm: name,
              resultCount: comics.length,
              sortedBy: "relevance",
            }
          : undefined,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching comics:", error);

    return NextResponse.json(
      {
        status: "error",
        error: "Failed to fetch comics",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
