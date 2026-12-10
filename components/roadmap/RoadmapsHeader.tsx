import { Edit3, Map, Plus } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Header for /roadmaps (shared with its loading screen). */
const RoadmapsHeader = () => (
  <PageHeader
    Icon={Map}
    title="Roadmaps"
    description="Step-by-step reading orders from the community. Start anywhere, follow the path."
    width="6xl"
    action={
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
    }
  />
);

export default RoadmapsHeader;
