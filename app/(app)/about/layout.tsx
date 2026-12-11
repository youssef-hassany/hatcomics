import { sectionMetadata } from "@/lib/seo";

export const metadata = sectionMetadata("about");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
