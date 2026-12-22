import { getPostShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import PostContent from "@/components/posts/PostContent";
import { Metadata } from "next";
import React from "react";
import { ArrowLeft, SearchX } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import StatusScreen from "@/components/ui/StatusScreen";
import { ComicButton } from "@/components/ui/comic";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbs, forumPost, graph } from "@/lib/jsonld";
import { getPostDetails } from "@/lib/post-details";
import { firstImage } from "@/lib/seo";
import type { PostWithUser } from "@/types/Post";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const share = await getPostShare(id);
  if (share) return shareMetadata(share);

  // Not public: the author's own draft, or nothing this viewer may know about
  const { userId } = await auth();
  const draft = await getPostDetails(id, userId);
  return draft
    ? { title: draft.title || "Draft", robots: { index: false, follow: false } }
    : notFoundMetadata("Post");
}

const page = async ({ params }: Props) => {
  const { id } = await params;
  const { userId } = await auth();

  // The whole post is rendered on the server so its text is in the HTML.
  const post = await getPostDetails(id, userId);

  if (!post) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="Post not found"
        description="This post doesn't exist, or its author deleted it."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/posts" icon={<ArrowLeft className="h-5 w-5" />}>
            All posts
          </ComicButton>
        }
      />
    );
  }

  const path = `/posts/${post.id}`;
  const structuredData = graph(
    forumPost({
      path,
      headline: post.title,
      html: post.content,
      author: post.user,
      datePublished: post.createdAt,
      dateModified: post.updatedAt,
      image: firstImage(post.content),
      comments: post._count.comments,
      likes: post._count.likes,
    }),
    breadcrumbs([
      { name: "HatComics", path: "/" },
      { name: "Posts", path: "/posts" },
      { name: post.title || "Post", path },
    ]),
  );

  return (
    <>
      {!post.isDraft && <JsonLd data={structuredData} />}
      <PostContent initialPost={JSON.parse(JSON.stringify(post)) as PostWithUser} />
    </>
  );
};

export default page;
