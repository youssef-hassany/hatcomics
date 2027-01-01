import { getComicShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import ComicContent from "@/components/comics/ComicContent";
import { prisma } from "@/lib/db";
import { Metadata } from "next";
import React from "react";
import ComicRatings from "@/components/reviews/ComicRatings";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";
import { auth } from "@clerk/nextjs/server";
import ComicReleases from "@/components/release/ComicReleases";
import StatusScreen from "@/components/ui/StatusScreen";
import {
  ComicButton,
  HalftoneSection,
  SectionHeading,
} from "@/components/ui/comic";
import { BookX } from "lucide-react";
import { reviewService } from "@/services/review.service";
import { releaseService } from "@/services/release.service";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbs, comicNode, graph } from "@/lib/jsonld";
import type { Review } from "@/types/Review";
import type { Release } from "@/types/Release";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const share = await getComicShare(id);
  return share ? shareMetadata(share) : notFoundMetadata("Comic");
}

const page = async ({ params }: Props) => {
  const { id } = await params;

  const comic = await prisma.comic.findFirst({
    where: { id },
    // Without these the page shows the plain urls until the API answers.
    include: {
      readingLinksData: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
    },
  });

  if (!comic) {
    return (
      <StatusScreen
        icon={<BookX />}
        sticker="404!"
        stickerTone="yellow"
        title="Comic not found"
        description="This comic doesn't exist, or it was removed from the collection."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/comics">
            Browse comics
          </ComicButton>
        }
      />
    );
  }

  const { userId } = await auth();
  const viewer = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      })
    : null;
  const canManageReleases = viewer?.role == "admin" || viewer?.role == "owner";

  // Rendered on the server so readers see them at once and crawlers see them
  // at all (they don't wait for the API calls the client makes).
  const [reviews, releases] = await Promise.all([
    reviewService.listByComic(userId, comic.id, null),
    releaseService.listByComic(comic.id),
  ]);
  // Same shape the API returns (dates as strings).
  const initialReviews = JSON.parse(JSON.stringify(reviews)) as Review[];
  const initialReleases = JSON.parse(JSON.stringify(releases)) as Release[];

  const structuredData = graph(
    comicNode(comic, releases, reviews),
    breadcrumbs([
      { name: "HatComics", path: "/" },
      { name: "Browse", path: "/browse" },
      { name: comic.name, path: `/comics/${comic.id}` },
    ]),
  );

  return (
    <>
      <JsonLd data={structuredData} />
      {/* @ts-expect-error: bla bla bla bla bla */}
      <ComicContent initialComic={comic} />

      <ComicReleases
        comicId={comic.id}
        canManage={canManageReleases}
        comicImage={comic.image}
        initialReleases={initialReleases}
      />

      <HalftoneSection variant="ink" width="5xl" className="py-14">
        <SectionHeading size="md" className="mb-8">
          Reviews
        </SectionHeading>
        <ComicRatings comicId={comic.id} initialReviews={initialReviews} />
        <ComicReviewForm comicId={comic.id} />
        <div className="mt-10">
          <ComicReviewsList comicId={comic.id} initialReviews={initialReviews} />
        </div>
      </HalftoneSection>
    </>
  );
};

export default page;
