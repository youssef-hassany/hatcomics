import { Map, Plus } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Header for /roadmaps/draft (shared with its loading screen). */
const MyRoadmapsHeader = () => (
  <PageHeader
    Icon={Map}
    title="My roadmaps"
    description="Your drafts and posted roadmaps. Open a draft to keep building it."
    width="6xl"
    action={
      <ComicButton href="/roadmaps/create" size="sm" shadow="orange" icon={<Plus className="h-5 w-5" />}>
        Create a roadmap
      </ComicButton>
    }
  />
);

export default MyRoadmapsHeader;
