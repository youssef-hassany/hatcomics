import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { Map as MapIcon, Star, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import PageHeader from "@/components/ui/PageHeader";
import { ComicPanel, HalftoneSection, SectionHeading, display } from "@/components/ui/comic";
import ComicTile from "@/components/browse/ComicTile";
import JsonLd from "@/components/seo/JsonLd";
import {
  MIN_CHARACTER_COMICS,
  byRating,
  characterIndex,
  getAllComics,
  type Character,
} from "@/lib/browse";
import { absoluteUrl, breadcrumbs, graph } from "@/lib/jsonld";
import { excerpt, pageMetadata, plainText } from "@/lib/seo";

/*
 * One page per character ("Batman comics"): their comics ranked by readers,
 * beginner-friendly picks, reading orders that include them and recent
 * reviews. Server-rendered and public, for searches like "best Batman comics"
 * or "where to start with Batman".
 */

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

async function findCharacter(slug: string): Promise<Character | null> {
  const comics = await getAllComics();
  return characterIndex(comics).get(decodeURIComponent(slug)) ?? null;
}

const getExtras = unstable_cache(
  async (name: string, comicIds: string[]) => {
    try {
      const [roadmaps, reviews] = await Promise.all([
        prisma.roadmap.findMany({
          where: {
            isPublic: true,
            entries: {
              some: {
                OR: [
                  { comicId: { in: comicIds } },
                  { comicName: { contains: name, mode: "insensitive" } },
                ],
              },
            },
          },
          orderBy: { likes: { _count: "desc" } },
          take: 12,
          select: {
            id: true,
            title: true,
            description: true,
            creator: { select: { username: true } },
            _count: { select: { entries: true } },
          },
        }),
        prisma.review.findMany({
          where: { comicId: { in: comicIds }, spoiler: false, description: { not: null } },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            rating: true,
            description: true,
            user: { select: { username: true } },
            comic: { select: { name: true } },
            release: { select: { title: true } },
          },
        }),
      ]);
      return { roadmaps, reviews };
    } catch (error) {
      console.error("Character page query failed:", error);
      return { roadmaps: [], reviews: [] };
    }
  },
  ["character-extras"],
  { revalidate: 3600 },
);

const describe = (c: Character) => {
  const top = [...c.comics].sort(byRating).slice(0, 3).map((x) => x.name);
  return `${c.comics.length} ${c.name} comics on HatComics, ranked by readers' ratings, with beginner-friendly picks, reading orders and reviews. Top rated: ${top.join(", ")}.`;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const character = await findCharacter(slug);
  if (!character) return { robots: { index: false, follow: false } };
  return pageMetadata({
    title: `${character.name} comics: best rated and where to start`,
    description: describe(character),
    path: `/characters/${character.slug}`,
    // A one-comic page says nothing the comic page doesn't
    noIndex: character.comics.length < MIN_CHARACTER_COMICS,
  });
}

export default async function CharacterPage({ params }: Props) {
  const { slug } = await params;
  const character = await findCharacter(slug);
  if (!character) notFound();

  const ranked = [...character.comics].sort(byRating);
  // The best-rated beginner-friendly picks; the full ranking follows below
  const starters = ranked.filter((c) => c.isBeginnerFriendly).slice(0, 8);
  const { roadmaps, reviews } = await getExtras(
    character.name,
    ranked.map((c) => c.id),
  );
  const path = `/characters/${character.slug}`;

  const structuredData = graph(
    {
      "@type": "CollectionPage",
      "@id": `${absoluteUrl(path)}#page`,
      url: absoluteUrl(path),
      name: `${character.name} comics`,
      description: describe(character),
      about: { "@type": "Thing", name: character.name },
      mainEntity: {
        "@type": "ItemList",
        name: `${character.name} comics, highest rated first`,
        itemListOrder: "https://schema.org/ItemListOrderDescending",
        numberOfItems: ranked.length,
        itemListElement: ranked.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.name,
          url: absoluteUrl(`/comics/${c.id}`),
        })),
      },
    },
    breadcrumbs([
      { name: "HatComics", path: "/" },
      { name: "Browse", path: "/browse" },
      { name: `${character.name} comics`, path },
    ]),
  );

  return (
    <div className="min-h-screen bg-[#101014]">
      <JsonLd data={structuredData} />
      <PageHeader
        Icon={Users}
        title={`${character.name} comics`}
        description={`${ranked.length} comics featuring ${character.name} in the HatComics library, highest rated first.${
          starters.length ? " Beginner-friendly ones are marked." : ""
        }`}
      />

      {starters.length > 0 && (
        <HalftoneSection variant="paper" width="7xl">
          <SectionHeading
            variant="onPaper"
            size="md"
            subtitle={`New to ${character.name}? HatComics marks these as beginner friendly.`}
          >
            Where to start
          </SectionHeading>
          <ol className="mt-8 space-y-3">
            {starters.map((c, i) => (
              <li key={c.id} className="text-xl font-semibold text-black">
                <span className={`${display.className} me-3 text-2xl`}>{i + 1}.</span>
                <Link href={`/comics/${c.id}`} className="underline decoration-2 underline-offset-2 hover:text-orange-600">
                  {c.name}
                </Link>
                {c.averageRating != null && (
                  <span className="ms-2 text-base text-zinc-700">★ {c.averageRating.toFixed(1)}</span>
                )}
              </li>
            ))}
          </ol>
        </HalftoneSection>
      )}

      <HalftoneSection variant="ink" width="7xl">
        <SectionHeading size="md" subtitle="Sorted by the community's average rating, then by number of reviews.">
          Highest rated
        </SectionHeading>
        <ol className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {ranked.map((comic) => (
            <li key={comic.id}>
              <ComicTile comic={comic} showPublisher />
            </li>
          ))}
        </ol>
      </HalftoneSection>

      {roadmaps.length > 0 && (
        <HalftoneSection variant="ink" width="7xl">
          <SectionHeading size="md" subtitle={`Step-by-step reading orders from members that include ${character.name}.`}>
            Reading orders
          </SectionHeading>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {roadmaps.map((r) => (
              <li key={r.id}>
                <ComicPanel fill="ink" shadow="orange">
                  <Link href={`/roadmaps/${r.id}`} className="group block">
                    <h3
                      dir="auto"
                      className={`${display.className} flex items-center gap-2 text-2xl tracking-wide group-hover:text-yellow-300`}
                    >
                      <MapIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {r.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-zinc-400">
                      {r._count.entries} steps · by @{r.creator.username}
                    </p>
                    {r.description && (
                      <p dir="auto" className="mt-3 text-zinc-300">
                        {excerpt(plainText(r.description), 200)}
                      </p>
                    )}
                  </Link>
                </ComicPanel>
              </li>
            ))}
          </ul>
        </HalftoneSection>
      )}

      {reviews.length > 0 && (
        <HalftoneSection variant="ink" width="7xl">
          <SectionHeading size="md" subtitle={`The latest spoiler-free reviews of ${character.name} comics.`}>
            What readers say
          </SectionHeading>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {reviews.map((r) => (
              <li key={r.id}>
                <ComicPanel fill="ink" shadow="orange">
                  <Link href={`/reviews/${r.id}`} className="group block">
                    <p className={`${display.className} text-2xl tracking-wide group-hover:text-yellow-300`} dir="auto">
                      {r.release ? r.release.title : r.comic.name}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-zinc-400">
                      <Star className="h-4 w-4 fill-yellow-300 text-yellow-300" aria-hidden="true" />
                      {r.rating}/5 · @{r.user.username}
                    </p>
                    <p dir="auto" className="mt-3 text-zinc-300">
                      {excerpt(plainText(r.description), 240)}
                    </p>
                  </Link>
                </ComicPanel>
              </li>
            ))}
          </ul>
        </HalftoneSection>
      )}
    </div>
  );
}
