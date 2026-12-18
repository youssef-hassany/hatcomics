import { permanentRedirect } from "next/navigation";

// Roadmaps are now a tab of /lists. Single roadmaps, create and drafts keep
// their /roadmaps/... addresses.
export default function RoadmapsPage() {
  permanentRedirect("/lists?tab=roadmaps");
}
