import type { Metadata } from "next";
import { getThoughtShare, notFoundMetadata, shareMetadata } from "@/lib/share";

type Props = { params: Promise<{ thoughtId: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { thoughtId } = await params;
  const share = await getThoughtShare(thoughtId);
  return share ? shareMetadata(share) : notFoundMetadata("Thought");
}

export default function Layout({ children }: Props) {
  return children;
}
