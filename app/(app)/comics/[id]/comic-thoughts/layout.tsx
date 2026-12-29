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
    title: `${comic.title}: comic thoughts`,
    description: `Readers' thoughts on ${comic.title} while they read it, with spoilers blurred until tapped. Share your own comic thoughts on HatComics.`,
    path: `/comics/${id}/comic-thoughts`,
    image: `/og/comic/${id}${v}`,
  });
}

export default function Layout({ children }: Props) {
  return children;
}
