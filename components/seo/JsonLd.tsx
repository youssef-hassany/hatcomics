import { jsonLdString } from "@/lib/jsonld";

/** Structured data for search engines and AI crawlers (schema.org JSON-LD). */
export default function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}
