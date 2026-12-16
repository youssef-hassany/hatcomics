import { ComicPanel, HalftoneSection, SectionHeading, display } from "@/components/ui/comic";
import type { Faq } from "@/lib/faq";

type Props = {
  title: string;
  subtitle?: string;
  faqs: Faq[];
  /** Arabic headings use the Arabic display font (see globals.css). */
  lang?: "en" | "ar";
};

/**
 * Plain questions and answers, all visible (no accordions), so readers,
 * search engines and AI assistants read the same text as the FAQPage data.
 */
export default function FaqSection({ title, subtitle, faqs, lang = "en" }: Props) {
  return (
    <HalftoneSection variant="paper" id="faq">
      <SectionHeading variant="onPaper" subtitle={subtitle}>
        {title}
      </SectionHeading>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {faqs.map(({ q, a }) => (
          <ComicPanel key={q} fill="white">
            <h3
              className={
                lang === "ar"
                  ? "ar-display text-2xl leading-snug"
                  : `${display.className} text-3xl leading-tight tracking-wide`
              }
            >
              {q}
            </h3>
            <p className="mt-3 text-lg font-medium leading-relaxed">{a}</p>
          </ComicPanel>
        ))}
      </div>
    </HalftoneSection>
  );
}
