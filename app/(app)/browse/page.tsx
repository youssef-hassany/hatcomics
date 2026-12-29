import Link from "next/link";
import { LibraryBig } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection, SectionHeading } from "@/components/ui/comic";
import ComicTile from "@/components/browse/ComicTile";
import JsonLd from "@/components/seo/JsonLd";
import { characterList, getAllComics, slugify, type BrowseComic } from "@/lib/browse";
import { absoluteUrl, breadcrumbs, graph, publisherName } from "@/lib/jsonld";
import { sectionMetadata } from "@/lib/seo";

/*
 * Public, server-rendered index of the whole library. /comics (the app's
 * searchable list) needs a sign-in and loads in the browser, so this is the
 * page search engines and signed-out visitors browse.
 */

export const revalidate = 3600;
export const metadata = sectionMetadata("browse");

export default async function BrowsePage() {
  const comics = await getAllComics();

  const publishers = new Map<string, BrowseComic[]>();
  for (const comic of comics) {
    const key = publisherName(comic.publisher);
    publishers.set(key, [...(publishers.get(key) ?? []), comic]);
  }
  const groups = [...publishers.entries()].sort((a, b) => b[1].length - a[1].length);
  const characters = characterList(comics);

  const structuredData = graph(
    {
      "@type": "CollectionPage",
      "@id": `${absoluteUrl("/browse")}#page`,
      url: absoluteUrl("/browse"),
      name: "Browse comics on HatComics",
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: comics.length,
        itemListElement: comics.map((c, i) => ({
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
    ]),
  );

  return (
    <div className="min-h-screen bg-[#101014]">
      <JsonLd data={structuredData} />
      <PageHeader
        Icon={LibraryBig}
        title="Browse comics"
        description={`All ${comics.length} comics in the HatComics library, by publisher. Open any of them for releases, reviews and readers' comic thoughts, no account needed.`}
      />

      {groups.length > 1 && (
        <HalftoneSection variant="ink" width="7xl" className="pb-0 pt-2">
          <nav aria-label="Publishers" className="flex flex-wrap gap-3">
            {groups.map(([name, list]) => (
              <a
                key={name}
                href={`#${slugify(name)}`}
                className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
              >
                {name} ({list.length})
              </a>
            ))}
            {characters.length > 0 && (
              <a
                href="#characters"
                className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
              >
                Characters
              </a>
            )}
          </nav>
        </HalftoneSection>
      )}

      {groups.map(([name, list]) => (
        <HalftoneSection key={name} variant="ink" width="7xl" id={slugify(name)}>
          <SectionHeading size="md" subtitle={`${list.length} comic${list.length === 1 ? "" : "s"}, A to Z.`}>
            {name}
          </SectionHeading>
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {list.map((comic) => (
              <li key={comic.id}>
                <ComicTile comic={comic} />
              </li>
            ))}
          </ul>
        </HalftoneSection>
      ))}

      {characters.length > 0 && (
        <HalftoneSection variant="paper" width="7xl" id="characters">
          <SectionHeading
            variant="onPaper"
            size="md"
            subtitle="Each character page ranks their comics by readers' ratings and marks where to start."
          >
            Browse by character
          </SectionHeading>
          <ul className="mt-10 flex flex-wrap gap-3">
            {characters.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/characters/${c.slug}`}
                  className="inline-block border-[3px] border-black bg-white px-3 py-1 text-lg font-bold text-black shadow-[3px_3px_0_0_#000] transition-colors hover:bg-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-orange-500 motion-reduce:transition-none"
                >
                  {c.name} <span className="text-zinc-600">({c.comics.length})</span>
                </Link>
              </li>
            ))}
          </ul>
        </HalftoneSection>
      )}
    </div>
  );
}
