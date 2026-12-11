import type { Metadata } from "next";
import { getComicShare, notFoundMetadata } from "@/lib/share";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const comic = await getComicShare(id);
  if (!comic) return notFoundMetadata("Comic");

  const v = comic.modifiedTime ? `?v=${comic.modifiedTime.getTime()}` : "";
  return pageMetadata({
    title: `${comic.title} book club`,
    description: `Readers' thoughts on ${comic.title} while they read it, with spoilers blurred until tapped. Join the ${comic.title} book club on HatComics.`,
    path: `/comics/${id}/book-club`,
    image: `/og/comic/${id}${v}`,
  });
}

export default function Layout({ children }: Props) {
  return children;
}
