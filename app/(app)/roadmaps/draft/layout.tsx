import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Your roadmaps");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
