import type { Metadata } from "next";
import EditorLoader from "@/components/studio/creator/EditorLoader";
import { sectionMetadata } from "@/lib/seo";

// Each comic exists only in the browser it was made in: nothing here for search engines.
export const metadata: Metadata = { ...sectionMetadata("studio-creator"), robots: { index: false } };

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditorLoader id={id} />;
}
