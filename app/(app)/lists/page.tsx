"use client";

import React, { Suspense } from "react";
import { List, ListOrdered, Map } from "lucide-react";
import ListsHeader, { type ListsTab } from "@/components/lists/ListsHeader";
import ListsFeed from "@/components/lists/ListsFeed";
import RoadmapsFeed from "@/components/roadmap/RoadmapsFeed";
import { PageTabPanel, PageTabs, useTabParam, type PageTab } from "@/components/ui/PageTabs";

const TABS: readonly PageTab<ListsTab>[] = [
  { id: "lists", label: "Lists", Icon: List },
  { id: "tier-lists", label: "Tier lists", Icon: ListOrdered },
  { id: "roadmaps", label: "Roadmaps", Icon: Map },
];

/** /lists: plain lists (default), tier lists (numbered rankings) and roadmaps. */
const ListsContent = () => {
  const [active, selectTab] = useTabParam(TABS);

  return (
    <div className="min-h-screen bg-[#101014]">
      <ListsHeader tab={active}>
        <PageTabs
          tabs={TABS}
          active={active}
          onChange={selectTab}
          label="Lists"
          idPrefix="lists"
          className="mt-10"
        />
      </ListsHeader>

      {/* Only the open tab renders, so only its feed loads */}
      <PageTabPanel idPrefix="lists" active={active}>
        {active === "lists" && <ListsFeed key="flat" type="flat" />}
        {active === "tier-lists" && <ListsFeed key="numbered" type="numbered" />}
        {active === "roadmaps" && <RoadmapsFeed />}
      </PageTabPanel>
    </div>
  );
};

// useSearchParams needs a Suspense boundary
const ListsPage = () => (
  <Suspense fallback={<div className="min-h-screen bg-[#101014]" />}>
    <ListsContent />
  </Suspense>
);

export default ListsPage;
