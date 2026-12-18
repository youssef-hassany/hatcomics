"use client";

import React, { Suspense } from "react";
import { Coffee, Newspaper } from "lucide-react";
import PostsHeader from "@/components/posts/PostsHeader";
import BlogPostsFeed from "@/components/posts/BlogPostsFeed";
import ComicThoughtsFeed from "@/components/book-club/ComicThoughtsFeed";
import { PageTabPanel, PageTabs, useTabParam, type PageTab } from "@/components/ui/PageTabs";

type TabId = "thoughts" | "blog";
const TABS: readonly PageTab<TabId>[] = [
  { id: "thoughts", label: "Comics thoughts", Icon: Coffee },
  { id: "blog", label: "Blog Posts", Icon: Newspaper },
];

/** /posts: book club thoughts from every comic (default) and blog posts. */
const PostsContent = () => {
  const [active, selectTab] = useTabParam(TABS);

  return (
    <div className="min-h-screen bg-[#101014]">
      <PostsHeader tab={active}>
        <PageTabs
          tabs={TABS}
          active={active}
          onChange={selectTab}
          label="Posts"
          idPrefix="posts"
          className="mt-10"
        />
      </PostsHeader>

      {/* Only the open tab renders, so only its feed loads */}
      <PageTabPanel idPrefix="posts" active={active}>
        {active === "thoughts" ? <ComicThoughtsFeed /> : <BlogPostsFeed />}
      </PageTabPanel>
    </div>
  );
};

// useSearchParams needs a Suspense boundary
const PostsPage = () => (
  <Suspense fallback={<div className="min-h-screen bg-[#101014]" />}>
    <PostsContent />
  </Suspense>
);

export default PostsPage;
