import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { pageMetadata } from "@/lib/seo";
import { notFoundMetadata } from "@/lib/share";

type Props = { params: Promise<{ userId: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { userId } = await params;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      _count: { select: { readlist: true } },
      readlist: {
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { comic: { select: { name: true } } },
      },
    },
  });
  if (!user) return notFoundMetadata("Readlist");

  const n = user._count.readlist;
  const names = user.readlist.map((r) => r.comic.name).join(", ");
  return pageMetadata({
    title: `@${user.username}'s readlist`,
    description: n
      ? `${n} comic${n === 1 ? "" : "s"} @${user.username} wants to read on HatComics${names ? `, including ${names}` : ""}.`
      : `Comics @${user.username} wants to read on HatComics.`,
    path: `/readlist/${userId}`,
  });
}

export default function Layout({ children }: Props) {
  return children;
}
