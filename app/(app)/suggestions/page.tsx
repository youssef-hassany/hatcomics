import Link from "next/link";
import { Lightbulb } from "lucide-react";
import SuggestionForm from "@/components/feedback/SuggestionForm";
import FormPageLayout from "@/components/ui/FormPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Requests & suggestions",
  description: "Ask for something you want on HatComics, or suggest a way to make it better.",
  path: "/suggestions",
});

const SuggestionsPage = () => (
  <FormPageLayout
    Icon={Lightbulb}
    title="Requests & suggestions"
    description="Ask for something you want on HatComics, or suggest a way to make it better."
  >
    <SuggestionForm />
    <p className="mt-10 text-base text-zinc-300">
      Want to rate the site instead?{" "}
      <Link
        href="/feedback"
        className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
      >
        Give feedback
      </Link>
    </p>
  </FormPageLayout>
);

export default SuggestionsPage;
