import { getPostShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import PostContent from "@/components/posts/PostContent";
import { prisma } from "@/lib/db";
import { Metadata } from "next";
import React from "react";
import { ArrowLeft, SearchX } from "lucide-react";
import StatusScreen from "@/components/ui/StatusScreen";
import { ComicButton } from "@/components/ui/comic";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const share = await getPostShare(id);
  return share ? shareMetadata(share) : notFoundMetadata("Post");
}

const page = async ({ params }: Props) => {
  const { id } = await params;

  const post = await prisma.post.findFirst({
    where: { id },
    select: {
      id: true,
      content: true,
      user: true,
      title: true,
      createdAt: true,
    },
  });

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

  return (
    // @ts-expect-error: bla bla bla bla bla
    <PostContent initialPost={post} />
  );
};

export default page;
