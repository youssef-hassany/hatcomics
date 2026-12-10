import { List, Plus } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton } from "@/components/ui/comic";

/** Grid for list previews (page + skeleton). */
export const listsGrid = "grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4";

/** Header for /lists (shared with its loading screen). */
const ListsHeader = () => (
  <PageHeader
    Icon={List}
    title="Lists"
    description="Rankings, favourites and reading guides put together by the community."
    action={
      <ComicButton href="/lists/create" size="sm" shadow="orange" icon={<Plus className="h-5 w-5" />}>
        Create a list
      </ComicButton>
    }
  />
);

export default ListsHeader;
