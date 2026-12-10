import { notFound } from "next/navigation";
import KitPreview from "./KitPreview";

/** Design-kit preview. Available in development only; 404 in production. */
export default function KitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <KitPreview />;
}
