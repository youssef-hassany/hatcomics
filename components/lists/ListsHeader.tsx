import React from "react";
import { Edit3, List, Plus } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Grid for list previews (page + skeleton). */
export const listsGrid = "grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4";

export type ListsTab = "lists" | "tier-lists" | "roadmaps";

const actions: Record<ListsTab, React.ReactNode> = {
  lists: (
    <ComicButton href="/lists/create" size="sm" shadow="orange" icon={<Plus className="h-5 w-5" />}>
      Create a list
    </ComicButton>
  ),
  "tier-lists": (
    <ComicButton
      href="/lists/create?type=numbered"
      size="sm"
      shadow="orange"
      icon={<Plus className="h-5 w-5" />}
    >
      Create a tier list
    </ComicButton>
  ),
  roadmaps: (
    <div className="flex flex-wrap gap-4">
      <ComicButton href="/roadmaps/create" size="sm" shadow="orange" icon={<Plus className="h-5 w-5" />}>
        Create a roadmap
      </ComicButton>
      <ComicButton
        href="/roadmaps/draft"
        size="sm"
        variant="outline"
        shadow="orange"
        icon={<Edit3 className="h-5 w-5" />}
      >
        My roadmaps
      </ComicButton>
    </div>
  ),
};

/** Header for /lists (shared with its loading screen); the buttons follow the open tab. */
const ListsHeader = ({ tab = "lists", children }: { tab?: ListsTab; children?: React.ReactNode }) => (
  <PageHeader
    Icon={List}
    title="Lists"
    description="Favourites, rankings and reading orders put together by the community."
    action={actions[tab]}
  >
    {children}
  </PageHeader>
);

export default ListsHeader;
