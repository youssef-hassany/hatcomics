"use client";

import { useGetRoadmapDetails } from "@/hooks/roadmaps/useGetRoadmapDetails";
import { useParams } from "next/navigation";
import Link from "next/link";
import React from "react";
import { ArrowLeft, ExternalLink, Pencil, SearchX } from "lucide-react";
import Avatar from "../ui/avatar";
import RoadmapLikeHandler from "./RoadmapLikeHandler";
import ShareButton from "@/components/common/ShareButton";
import { CommentsSection } from "../comments";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import PageLoadingSpinner from "../ui/PageLoadingSpinner";
import StatusScreen from "../ui/StatusScreen";
import {
  ComicBadge,
  ComicButton,
  HalftoneSection,
  SectionHeading,
  display,
} from "@/components/ui/comic";
import { RoadmapType } from "@/types/Roadmap";

interface Props {
  /** Rendered on the server, so the reading order is in the HTML. */
  initialRoadmap?: RoadmapType;
}

const RoadmapPageClient = ({ initialRoadmap }: Props) => {
  const { id: roadmapId } = useParams();
  const { data: roadmap, isLoading } = useGetRoadmapDetails(
    roadmapId as string,
    initialRoadmap,
  );
  const { data: loggedInUser } = useGetLoggedInUser();

  if (isLoading) return <PageLoadingSpinner />;

  if (!roadmap) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="Roadmap not found"
        description="This roadmap doesn't exist, or its creator deleted it."
        showSupport={false}
        actions={
          <ComicButton
            size="sm"
            href="/lists?tab=roadmaps"
            icon={<ArrowLeft className="h-5 w-5" />}
          >
            All roadmaps
          </ComicButton>
        }
      />
    );
  }

  const isOwner = loggedInUser?.id === roadmap.creator.id;

  return (
    <div className="min-h-screen bg-[#101014]">
      {/* Hero */}
      <HalftoneSection
        variant="ink"
        width="6xl"
        className="pb-12 pt-16 md:pt-10"
      >
        <Link
          href="/lists?tab=roadmaps"
          className="mb-8 hidden items-center gap-1 text-base font-bold text-orange-500 md:inline-flex transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All roadmaps
        </Link>

        {roadmap.image && (
          <img
            src={roadmap.image}
            alt=""
            className="mb-10 aspect-[21/9] w-full border-4 border-zinc-100 object-cover shadow-[8px_8px_0_0_#ea580c]"
          />
        )}

        <div className="mb-3 flex flex-wrap gap-2">
          {!roadmap.isPublic && <ComicBadge tone="yellow">Draft</ComicBadge>}
          <ComicBadge tone="white">
            {roadmap.entries.length} comic
            {roadmap.entries.length === 1 ? "" : "s"}
          </ComicBadge>
        </div>

        <SectionHeading as="h1" size="lg" tilt>
          <span dir="auto">{roadmap.title}</span>
        </SectionHeading>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/profile/${roadmap.creator.username}`}
            className="group flex items-center gap-3 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
          >
            <Avatar
              url={roadmap.creator.photo || ""}
              username={roadmap.creator.username}
              badges={roadmap.creator.badges}
              width={48}
              height={48}
              className="h-12 w-12"
            />
            <span>
              <span className="block text-xs font-bold uppercase tracking-wider text-orange-500">
                Created by
              </span>
              <span className="text-lg font-bold text-zinc-100 group-hover:text-yellow-300">
                {roadmap.creator.fullname}
              </span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 text-zinc-200">
            <RoadmapLikeHandler roadmap={roadmap} />
            <ShareButton
              contentType="roadmap"
              contentTitle={roadmap.title}
              contentPublisher={roadmap.creator.username}
            />
            {isOwner && (
              <ComicButton
                href={`/roadmaps/${roadmap.id}/manage`}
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
      </HalftoneSection>

      {/* About */}
      {roadmap.description && (
        <HalftoneSection variant="paper" width="4xl" className="py-14">
          <div className="mx-auto max-w-3xl">
            <h2
              className={`${display.className} mb-4 text-3xl tracking-wide text-zinc-900`}
            >
              About this roadmap
            </h2>
            <div
              dir="auto"
              className="comic-prose comic-prose-paper rich-text-editor text-lg text-zinc-900"
              dangerouslySetInnerHTML={{ __html: roadmap.description }}
            />
          </div>
        </HalftoneSection>
      )}

      {/* Reading order */}
      <HalftoneSection variant="ink" width="5xl" className="py-16">
        <SectionHeading as="h2" size="md" className="mb-12">
          Reading order
        </SectionHeading>

        {roadmap.entries.length === 0 ? (
          <p className="border-4 border-dashed border-zinc-700 p-10 text-center text-lg text-zinc-300">
            No comics on this roadmap yet.
          </p>
        ) : (
          <div className="relative">
            {/* Spine */}
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-5 top-0 w-1 bg-orange-600 md:left-1/2 md:-translate-x-1/2"
            />
            <ol className="relative space-y-12 md:space-y-16">
              {roadmap.entries.map((comic, index) => {
                const isLeft = index % 2 === 0;
                const cover = comic.image ? comic.image : comic.comic?.image;

                return (
                  <li key={comic.id} className="relative">
                    <span
                      className={`${display.className} absolute left-5 top-0 z-10 flex h-11 w-11 -translate-x-1/2 items-center justify-center border-[3px] border-black bg-yellow-300 text-2xl text-black md:left-1/2`}
                    >
                      {index + 1}
                    </span>

                    <article
                      className={`ml-14 border-4 border-zinc-100 bg-zinc-900 shadow-[6px_6px_0_0_#ea580c] md:ml-0 md:w-[calc(50%-3rem)] ${
                        isLeft ? "md:mr-auto" : "md:ml-auto"
                      }`}
                    >
                      <div className="flex gap-4 p-4">
                        {cover && (
                          <img
                            src={cover}
                            alt=""
                            className="w-24 shrink-0 self-start border-[3px] border-black object-cover sm:w-28"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <h3
                            dir="auto"
                            className={`${display.className} text-2xl leading-tight tracking-wide text-zinc-100`}
                          >
                            {comic.title}
                          </h3>
                          {comic.description && (
                            <div
                              dir="auto"
                              className="comic-prose rich-text-editor mt-2 text-base text-zinc-300"
                              dangerouslySetInnerHTML={{
                                __html: comic.description,
                              }}
                            />
                          )}
                        </div>
                      </div>

                      {comic.comicId && (
                        <div className="border-t-2 border-dashed border-zinc-700 px-4 py-3">
                          <a
                            href={`/comics/${comic.comicId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-base font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
                          >
                            Open the comic
                            <ExternalLink
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            <span className="sr-only">
                              (opens in a new tab)
                            </span>
                          </a>
                        </div>
                      )}
                    </article>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </HalftoneSection>

      <HalftoneSection variant="ink" width="4xl" className="py-14">
        <CommentsSection referenceId={roadmap.id} type="roadmap" />
      </HalftoneSection>
    </div>
  );
};

export default RoadmapPageClient;
