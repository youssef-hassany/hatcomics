import Link from "next/link";
import { MessageSquare } from "lucide-react";
import FeedbackForm from "@/components/feedback/FeedbackForm";
import FormPageLayout from "@/components/ui/FormPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Feedback",
  description: "Rate HatComics and tell us what you think of it.",
  path: "/feedback",
});

const FeedbackPage = () => (
  <FormPageLayout
    Icon={MessageSquare}
    title="Feedback"
    description="Tell us what you think of HatComics: stars, a few words, or both."
  >
    <FeedbackForm />
    <p className="mt-10 text-base text-zinc-300">
      Want something added to the site?{" "}
      <Link
        href="/suggestions"
        className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
      >
        Send a suggestion
      </Link>
    </p>
  </FormPageLayout>
);

export default FeedbackPage;
