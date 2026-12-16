import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getThoughtDetails } from "@/lib/thought-details";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ thoughtId: string }> }
) {
  try {
    const { userId } = await auth();

    const { thoughtId } = await params;
    if (!thoughtId) {
      return NextResponse.json(
        { status: "error", message: "comicId or thoughtId missing" },
        { status: 401 }
      );
    }

    const thought = await getThoughtDetails(thoughtId, userId);

    return NextResponse.json(
      { status: "success", data: thought },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error creating thought:", error);
    return NextResponse.json(
      { status: "error", message: `Internal server error: ${error}` },
      { status: 500 }
    );
  }
}
