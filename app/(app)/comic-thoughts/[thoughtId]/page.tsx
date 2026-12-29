import { auth } from "@clerk/nextjs/server";
import ThoughtPageClient from "@/components/book-club/ThoughtPageClient";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbs, forumPost, graph } from "@/lib/jsonld";
import { getThoughtDetails } from "@/lib/thought-details";
import type { ThoughtPreview } from "@/types/Post";

type Props = { params: Promise<{ thoughtId: string }> };

export default async function ThoughtPage({ params }: Props) {
  const { thoughtId } = await params;
  const { userId } = await auth();

  // Rendered on the server so the thought is in the HTML. When it's missing,
  // the client shows its "not found" screen.
  const thought = await getThoughtDetails(thoughtId, userId);

  const structuredData =
    thought &&
    graph(
      forumPost({
        path: `/comic-thoughts/${thought.id}`,
        html: thought.content,
        spoiler: thought.hasSpoiler,
        author: thought.user,
        datePublished: thought.createdAt,
        dateModified: thought.updatedAt,
        image: thought.hasSpoiler ? null : thought.attachments[0],
        comments: thought._count.comments,
        likes: thought._count.likes,
        about: thought.comic
          ? { name: thought.comic.name, path: `/comics/${thought.comic.id}` }
          : undefined,
      }),
      breadcrumbs([
        { name: "HatComics", path: "/" },
        ...(thought.comic
          ? [
              { name: thought.comic.name, path: `/comics/${thought.comic.id}` },
              { name: "Comic thoughts", path: `/comics/${thought.comic.id}/comic-thoughts` },
            ]
          : [{ name: "Comic thoughts", path: "/comic-thoughts" }]),
        { name: `Thought by ${thought.user.username}`, path: `/comic-thoughts/${thought.id}` },
      ]),
    );

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <ThoughtPageClient
        thoughtId={thoughtId}
        initialThought={
          thought ? (JSON.parse(JSON.stringify(thought)) as ThoughtPreview) : undefined
        }
      />
    </>
  );
}
