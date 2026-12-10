import { Library } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

/** Header for /readlist/[userId] and its loading/error screens. */
const ReadlistHeader = ({ count }: { count?: number }) => (
  <PageHeader
    Icon={Library}
    title="Readlist"
    description={
      count === undefined
        ? "Every comic saved to this readlist."
        : `${count} comic${count === 1 ? "" : "s"} saved to this readlist.`
    }
  />
);

export default ReadlistHeader;
