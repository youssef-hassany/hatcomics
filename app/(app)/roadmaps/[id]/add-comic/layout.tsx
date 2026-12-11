import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Add a comic to the roadmap");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
