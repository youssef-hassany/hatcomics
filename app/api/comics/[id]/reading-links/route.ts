import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireStaff } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { plainLinkSchema, readingLinkSchema } from "@/lib/reading-links";

type Context = { params: Promise<{ id: string }> };

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Adds a reading link to a comic. */
export async function POST(request: NextRequest, { params }: Context) {
  try {
    const guard = await requireStaff();
    if (!guard.ok) return guard.response;

    const body = readingLinkSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail(400, body.error.issues[0].message);

    const { id } = await params;
    const comic = await prisma.comic.findUnique({ where: { id }, select: { id: true } });
    if (!comic) return fail(404, "Comic not found");

    const link = await prisma.readingLink.create({ data: { ...body.data, comicId: id } });
    return NextResponse.json({ status: "success", data: link });
  } catch (error) {
    console.error("POST /comics/reading-links error:", error);
    return fail(500, "Internal server error");
  }
}

/** Swaps one of a comic's plain urls for `next`, or removes it when `next` is null. */
async function changePlainLink(comicId: string, link: string, next: string | null) {
  const comic = await prisma.comic.findUnique({
    where: { id: comicId },
    select: { readingLinks: true },
  });
  if (!comic?.readingLinks.includes(link)) return fail(404, "Reading link not found");

  const readingLinks = comic.readingLinks.flatMap((existing) =>
    existing !== link ? [existing] : next ? [next] : [],
  );
  await prisma.comic.update({ where: { id: comicId }, data: { readingLinks } });
  return NextResponse.json({ status: "success", data: { readingLinks } });
}

/** Changes a plain url from Comic.readingLinks. Other links are at [linkId]. */
export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const body = plainLinkSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return fail(400, body.error.issues[0].message);

    return await changePlainLink((await params).id, body.data.link, body.data.url);
  } catch (error) {
    console.error("PATCH /comics/reading-links error:", error);
    return fail(500, "Internal server error");
  }
}

/** Removes a plain url from Comic.readingLinks. Other links are at [linkId]. */
export async function DELETE(request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const body = plainLinkSchema.pick({ link: true }).safeParse(await request.json().catch(() => null));
    if (!body.success) return fail(400, "Say which link to delete.");

    return await changePlainLink((await params).id, body.data.link, null);
  } catch (error) {
    console.error("DELETE /comics/reading-links error:", error);
    return fail(500, "Internal server error");
  }
}
