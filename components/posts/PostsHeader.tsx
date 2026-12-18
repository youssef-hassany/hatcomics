import React from "react";
import { BookOpen, Newspaper, PenLine } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Grid used by the posts feed and its skeletons. */
export const postsGrid = "grid gap-8 md:grid-cols-2";

/**
 * Header for /posts (shared with its loading screen). The action follows the
 * open tab: blog posts are written here, thoughts in a comic's book club.
 */
const PostsHeader = ({
  tab = "thoughts",
  children,
}: {
  tab?: "thoughts" | "blog";
  /** The page tabs. */
  children?: React.ReactNode;
}) => (
  <PageHeader
    Icon={Newspaper}
    title="Posts"
    description="What readers think of the comics they're reading, and blog posts from the community."
    action={
      tab === "blog" ? (
        <ComicButton href="/posts/create" size="sm" shadow="orange" icon={<PenLine className="h-5 w-5" />}>
          Write a post
        </ComicButton>
      ) : (
        <ComicButton href="/comics" size="sm" shadow="orange" icon={<BookOpen className="h-5 w-5" />}>
          Pick a comic to talk about
        </ComicButton>
      )
    }
  >
    {children}
  </PageHeader>
);

export default PostsHeader;
