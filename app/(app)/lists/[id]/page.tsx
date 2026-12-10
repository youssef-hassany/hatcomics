import { CommentsSection } from "@/components/comments";
import ComponentProtector from "@/components/common/ComponentProtector";
import LikeHandler from "@/components/common/LikeHandler";
import ShareButton from "@/components/common/ShareButton";
import ListItems from "@/components/lists/ListItems";
import StatusScreen from "@/components/ui/StatusScreen";
import {
  ComicBadge,
  ComicButton,
  HalftoneSection,
  SectionHeading,
} from "@/components/ui/comic";
import { listService } from "@/services/list.service";
import { userService } from "@/services/user.service";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft, Pencil, SearchX } from "lucide-react";
import { Metadata } from "next";
import Link from "next/link";
import React from "react";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  const list = await listService.getList(id);

  if (!list) {
    return {
      title: "List Not Found",
      description: "The requested list could not be found.",
    };
  }

  // Extract plain text from HTML content for description
  const plainTextContent = list.title;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com";
  const listUrl = `${baseUrl}/lists/${id}`;

  return {
    title: `${list.title} | HatComics - Comic Reviews & Discussion`,
    description: plainTextContent,
    authors: [{ name: list.creator.fullname }],

    // Open Graph for social sharing
    openGraph: {
      title: list.title as string,
      description: plainTextContent,
      url: listUrl,
      siteName: "HatComics",
      type: "article",
      publishedTime: list.createdAt.toISOString(),
      modifiedTime: list.updatedAt?.toISOString(),
      authors: [list.creator.fullname],
      images: [
        {
          url: list.image || `${baseUrl}/hatcomics.png`,
          width: 1080,
          height: 1750,
          alt: list.title as string,
        },
      ],
    },

    // Twitter Card
    twitter: {
      card: "summary_large_image",
      title: list.title as string,
      description: plainTextContent,
      creator: `@${list.creator.username || list.creator.fullname}`,
      images: [list.image || `${baseUrl}/hatcomics.png`],
    },

    // JSON-LD structured data
    other: {
      "article:author": list.creator.fullname,
      "article:published_time": list.createdAt.toISOString(),
      "article:modified_time":
        list.updatedAt?.toISOString() || list.createdAt.toISOString(),
    },
  };
}

const ListPage = async ({ params }: Props) => {
  const { userId } = await auth();
  const visitor = userId && (await userService.getUserById(userId));

  const { id } = await params;
  const list = await listService.getList(id, userId!);

  if (!list) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="List not found"
        description="This list doesn't exist, or its creator deleted it."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/lists" icon={<ArrowLeft className="h-5 w-5" />}>
            All lists
          </ComicButton>
        }
      />
    );
  }

  const isOwner = !!visitor && list.createdBy === visitor.id;

  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="6xl" className="pb-12 pt-16 md:pt-10">
        <Link
          href="/lists"
          className="mb-8 inline-flex items-center gap-1 text-base font-bold text-orange-500 transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All lists
        </Link>

        <div className="flex flex-col gap-8 sm:flex-row sm:items-end">
          {list.image && (
            <img
              src={list.image}
              alt=""
              className="w-32 shrink-0 -rotate-2 border-4 border-zinc-100 shadow-[6px_6px_0_0_#ea580c] sm:w-40"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex flex-wrap gap-2">
              <ComicBadge tone={list.type === "numbered" ? "orange" : "sky"}>
                {list.type === "numbered" ? "Ranked list" : "List"}
              </ComicBadge>
              <ComicBadge tone="white">
                {list.entries.length} item{list.entries.length === 1 ? "" : "s"}
              </ComicBadge>
            </div>
            <SectionHeading as="h1" size="md" tilt>
              <span dir="auto">{list.title}</span>
            </SectionHeading>
            <p className="mt-3 text-lg text-zinc-300">
              by{" "}
              <Link
                href={`/profile/${list.creator.username}`}
                className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
              >
                {list.creator.fullname}
              </Link>
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-zinc-200">
              <ComponentProtector>
                <div className="-ml-2">
                  <LikeHandler
                    contentId={list.id}
                    contentType="list"
                    isLikedByCurrentUser={list.isLikedByCurrentUser}
                    likesInitialCount={list._count.likes}
                  />
                </div>
              </ComponentProtector>
              <ShareButton
                contentPublisher={list.creator.fullname}
                contentTitle={list.title}
                contentType="list"
              />
              {isOwner && (
                <ComicButton
                  href={`/lists/${list.id}/manage`}
                  size="sm"
                  variant="outline"
                  shadow="orange"
                  className="ml-2 px-3 py-0.5 text-base"
                  icon={<Pencil className="h-4 w-4" />}
                >
                  Manage
                </ComicButton>
              )}
            </div>
          </div>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="ink" width="6xl" className="py-14">
        <ListItems items={list.entries} type={list.type} />
      </HalftoneSection>

      <HalftoneSection variant="ink" width="4xl" className="py-14">
        <CommentsSection referenceId={list.id} type="list" />
      </HalftoneSection>
    </div>
  );
};

export default ListPage;
