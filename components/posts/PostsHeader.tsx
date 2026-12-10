import { Newspaper, PenLine } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Grid used by the posts feed and its skeletons. */
export const postsGrid = "grid gap-8 md:grid-cols-2";

/** Header for /posts (shared with its loading screen). */
const PostsHeader = () => (
  <PageHeader
    Icon={Newspaper}
    title="Posts"
    description="Articles, hot takes and threads from the community."
    action={
      <ComicButton
        href="/posts/create"
        size="sm"
        shadow="orange"
        icon={<PenLine className="h-5 w-5" />}
      >
        Write a post
      </ComicButton>
    }
  />
);

export default PostsHeader;
