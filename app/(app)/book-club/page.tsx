import { permanentRedirect } from "next/navigation";

// The book club feed is now the default tab of /posts ("Comics thoughts").
// Single thoughts stay at /book-club/[thoughtId].
export default function BookClubsPage() {
  permanentRedirect("/posts");
}
