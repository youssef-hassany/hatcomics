import { privatePage } from "@/lib/seo";

export const metadata = privatePage("Write a post");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
