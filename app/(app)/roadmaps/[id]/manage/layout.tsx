import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Manage roadmap");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
