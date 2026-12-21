"use client";

import {
  Clock,
  User,
  BookOpen,
  Users,
  Pencil,
  Plus,
  ExternalLink,
  Coffee,
  ChevronRight,
} from "lucide-react";
import { ComicPreview } from "@/types/Comic";
import { useGetComic } from "@/hooks/comics/useGetComic";
import ComicContentSkeleton from "./ComicContentSkeleton";
import { useState } from "react";
import { Modal } from "../ui/modal";
import UpdateComicForm from "./UpdateComicForm";
import { Button } from "../ui/button";
import AddReadingLinkForm from "./AddReadingLinkForm";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { ReadlistToggleButton } from "./ReadlistToggleButton";
// import { sendLinkToReadingLinkTable } from "@/app/actions/actions";
// import { toast } from "sonner";
import Link from "next/link";
import ShareButton from "@/components/common/ShareButton";
import { characterPath } from "@/lib/slug";
import {
  ComicBadge,
  HalftoneSection,
  SectionHeading,
  StarRating,
  display,
} from "@/components/ui/comic";

/** Translator-picked link colours, mapped to bright comic fills (black text on all). */
const readingLinkFills: Record<string, string> = {
  orange: "bg-orange-500",
  yellow: "bg-yellow-300",
  rose: "bg-rose-400",
  cyan: "bg-cyan-300",
  blue: "bg-blue-400",
  white: "bg-white",
  green: "bg-green-400",
  purple: "bg-purple-400",
  red: "bg-red-500",
  lime: "bg-lime-300",
};

interface ComicContentProps {
  initialComic: ComicPreview;
}

const ComicContent = ({ initialComic }: ComicContentProps) => {
  const { data: comic, isPending } = useGetComic(initialComic.id);
  const { data: user } = useGetLoggedInUser();

  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [isAddReadingLinkOpen, setIsAddReadingLinkOpen] = useState(false);

  const currentComic = comic || initialComic;
  const isUserAccessible =
    user?.role === "admin" ||
    user?.role === "translator" ||
    user?.role === "owner";
  const isUserAdmin = user?.role === "admin" || user?.role === "owner";

  // const [isSendingToTable, setIsSendingToTable] = useState(false);

  // const handleSendLinksToTable = async () => {
  //   setIsSendingToTable(true);

  //   try {
  //     await sendLinkToReadingLinkTable({
  //       comicId: comic?.id as string,
  //       links: comic?.readingLinks as string[],
  //     });

  //     toast.success("Links Added to the table");
  //   } catch (error) {
  //     console.error(error);
  //     toast.success("failed to add Links to the table, try again");
  //   }

  //   setIsSendingToTable(false);
  // };

  if (isPending && !initialComic) {
    return <ComicContentSkeleton />;
  }

  const addedOn = new Date(currentComic.createdAt).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "long", day: "numeric" },
  );

  const facts = [
    { icon: <User />, label: "Publisher", value: currentComic.publisher },
    {
      icon: <Users />,
      label: currentComic.authors.length === 1 ? "Author" : "Authors",
      value: currentComic.authors.map((author, idx) => (
        <span className="block" key={idx}>
          {author}
        </span>
      )),
    },
    {
      icon: <BookOpen />,
      label: "Issues",
      value: currentComic.isGraphicNovel
        ? "Graphic novel"
        : `${currentComic.numberOfIssues}${currentComic.ongoing ? "+ (ongoing)" : ""}`,
    },
    { icon: <Clock />, label: "Added", value: addedOn },
  ];

  return (
    <div className="bg-[#101014]">
      {/* Hero: cover, reader actions and facts */}
      <HalftoneSection variant="ink" width="6xl" className="pb-16 pt-16 md:pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
          {/* Cover + actions */}
          <div className="mx-auto w-full max-w-xs lg:col-span-1 lg:max-w-none">
            <div className="aspect-[2/3] border-4 border-zinc-100 bg-zinc-900 shadow-[9px_9px_0_0_#ea580c]">
              <img
                src={currentComic.image || "/placeholder-comic.jpg"}
                alt={`${currentComic.name} cover`}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="mt-8 space-y-4">
              {/* Readlist: the main reader action */}
              {comic && user && (
                <ReadlistToggleButton
                  comicId={comic?.id}
                  userId={user?.id}
                  isInReadlist={comic.isInReadlist}
                  size="sm"
                  className="w-full"
                />
              )}

              {/* Book club */}
              {comic?.id && (
                <Link
                  href={`/comics/${comic?.id}/book-club`}
                  className="group flex items-center gap-3 border-4 border-black bg-yellow-300 p-3 text-black shadow-[5px_5px_0_0_#ea580c] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black text-yellow-300">
                    <Coffee size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`${display.className} block text-2xl leading-none tracking-wide`}>
                      Book club
                    </span>
                    <span className="block text-sm font-semibold">
                      Share what you think as you read
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
              )}

              {/* Staff tools, set apart from reader actions */}
              {isUserAccessible && (
                <div className="border-t-4 border-dashed border-zinc-700 pt-4">
                  <p className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-500">
                    Staff tools
                  </p>
                  <div className="flex gap-3">
                    {isUserAdmin && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setIsUpdateOpen(true)}
                        className="flex-1"
                      >
                        <Pencil size={16} aria-hidden="true" />
                        Edit
                      </Button>
                    )}

                    <Button
                      type="button"
                      onClick={() => setIsAddReadingLinkOpen(true)}
                      className="flex-1"
                    >
                      <Plus size={16} aria-hidden="true" />
                      Add link
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="lg:col-span-2">
            <SectionHeading as="h1" size="lg" tilt>
              <span dir="auto">{currentComic.name}</span>
            </SectionHeading>

            <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
              {currentComic.averageRating ? (
                <span className="flex items-center gap-2">
                  <StarRating value={currentComic.averageRating} size={22} />
                  <span className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                    {currentComic.averageRating.toFixed(1)}
                  </span>
                  <span className="text-base font-medium text-zinc-400">
                    ({currentComic.totalReviews} review
                    {currentComic.totalReviews !== 1 ? "s" : ""})
                  </span>
                </span>
              ) : (
                <span className="text-base italic text-zinc-400">
                  No ratings yet. Be the first to review it below.
                </span>
              )}

              {currentComic.isBeginnerFriendly && (
                <ComicBadge tone="sky">Beginner friendly</ComicBadge>
              )}

              <span className="ml-auto text-zinc-100">
                <ShareButton
                  contentType="comic"
                  contentTitle={currentComic.name}
                  contentPublisher={currentComic.publisher}
                  url={
                    typeof window !== "undefined"
                      ? `${window.location.origin}/comics/${currentComic.id}`
                      : ""
                  }
                  title={currentComic.name}
                  text={`${currentComic.name} on HatComics: releases, reviews and where to read it.`}
                />
              </span>
            </div>

            {/* Facts */}
            <dl className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex gap-3 border-[3px] border-zinc-700 bg-zinc-900 px-4 py-3"
                >
                  <span className="mt-0.5 text-orange-500 [&>svg]:h-5 [&>svg]:w-5" aria-hidden="true">
                    {fact.icon}
                  </span>
                  <div className="min-w-0">
                    <dt className={`${display.className} text-lg leading-none tracking-wide text-zinc-400`}>
                      {fact.label}
                    </dt>
                    <dd className="mt-1 font-semibold text-zinc-100">{fact.value}</dd>
                  </div>
                </div>
              ))}
            </dl>

            {/* Characters */}
            {currentComic.characters &&
              currentComic.characters.length > 0 && (
                <div className="mt-8">
                  <h3 className={`${display.className} mb-3 text-2xl tracking-wide text-zinc-100`}>
                    Characters
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {currentComic.characters.map((char, idx) => (
                      <Link
                        key={`char-${idx}`}
                        href={characterPath(char)}
                        title={`More ${char} comics`}
                        className="transition-transform hover:-rotate-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
                      >
                        <ComicBadge tone="white">{char}</ComicBadge>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

            {/* Reading links (translator-specific, coloured) */}
            {currentComic.readingLinksData &&
              currentComic.readingLinksData.length > 0 && (
                <div className="mt-8">
                  <h3 className={`${display.className} mb-3 text-2xl tracking-wide text-zinc-100`}>
                    Where to read
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {currentComic.readingLinksData.map((link) => (
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={link.url}
                        key={`${link.id}`}
                        className={`inline-flex items-center gap-2 border-[3px] border-black px-3 py-1.5 text-base font-bold text-black shadow-[3px_3px_0_0_#f4f4f5] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 ${
                          readingLinkFills[link.color] || "bg-zinc-300"
                        }`}
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        {link.translatorName} ({link.language})
                      </a>
                    ))}
                  </div>
                </div>
              )}

            {/* Legacy plain reading links */}
            {currentComic?.readingLinks &&
              currentComic?.readingLinks?.length > 0 &&
              currentComic?.readingLinksData?.length === 0 && (
                <div className="mt-8">
                  <h3 className={`${display.className} mb-3 text-2xl tracking-wide text-zinc-100`}>
                    Where to read
                  </h3>
                  <div className="flex flex-col gap-3">
                    {currentComic.readingLinks.map((link, index) => (
                      <a
                        key={index}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 overflow-hidden break-all font-semibold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
                        title={link}
                      >
                        <ExternalLink className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {link.length > 50 ? `${link.slice(0, 50)}...` : link}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      </HalftoneSection>

      {/* Description: a paper page */}
      {currentComic.description && (
        <HalftoneSection variant="paper" width="4xl" className="py-14">
          <SectionHeading variant="onPaper" size="md" className="mb-8">
            About this comic
          </SectionHeading>
          <div
            className="comic-prose comic-prose-paper rich-text-editor text-zinc-900"
            dangerouslySetInnerHTML={{
              __html: currentComic.description,
            }}
          />
        </HalftoneSection>
      )}

      {comic && isUserAdmin && (
        <Modal
          isOpen={isUpdateOpen}
          onClose={() => setIsUpdateOpen(false)}
          title="Edit comic"
        >
          <UpdateComicForm
            comic={comic}
            onSuccess={() => setIsUpdateOpen(false)}
            onCancel={() => setIsUpdateOpen(false)}
          />
        </Modal>
      )}

      {comic && isUserAccessible && (
        <Modal
          isOpen={isAddReadingLinkOpen}
          onClose={() => setIsAddReadingLinkOpen(false)}
          title="Add reading link"
        >
          <AddReadingLinkForm
            comicId={comic.id}
            onSuccess={() => setIsAddReadingLinkOpen(false)}
            onCancel={() => setIsAddReadingLinkOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
};

export default ComicContent;
