import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { notFoundMetadata } from "@/lib/share";

type Props = { params: Promise<{ username: string }>; children: React.ReactNode };

// Profiles need a sign-in (see middleware.ts), so they are kept out of search.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const user = await prisma.user.findUnique({
    where: { username: decodeURIComponent(username) },
    select: { fullname: true, username: true },
  });
  if (!user) return notFoundMetadata("Profile");
  return {
    title: `${user.fullname} (@${user.username})`,
    robots: { index: false, follow: false },
  };
}

export default function Layout({ children }: Props) {
  return children;
}
