import React from "react";
import Link from "next/link";
import { CheckCircle, Clock, Send, Shield, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataDeletionForm, { PRIVACY_EMAIL } from "@/components/common/DataDeletionForm";
import { CaptionBox, ComicPanel, HalftoneSection, display } from "@/components/ui/comic";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Delete your data",
  description:
    "How to ask HatComics to permanently delete your account and data: send the request, we process it within 30 days and email you a confirmation.",
  path: "/data-deletion",
});

const steps = [
  { Icon: Send, title: "Send the request", text: "Fill in the form below. It sends us an email from your account address." },
  { Icon: Clock, title: "We process it", text: "We handle requests within 30 days and email you a confirmation." },
  { Icon: CheckCircle, title: "Done", text: "Your data is permanently removed from our systems and backups." },
];

const deleted = [
  {
    title: "Account information",
    items: [
      "Profile information and preferences",
      "Login credentials and session data",
      "Account settings",
      "Facebook authentication tokens",
    ],
  },
  {
    title: "Usage data",
    items: [
      "Reading history and bookmarks",
      "Comments and reviews",
      "Analytics and usage statistics",
      "Device and browser information",
    ],
  },
];

const DataDeletionPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Trash2}
        title="Delete your data"
        description="Ask us to permanently remove your HatComics account and everything tied to it."
        width="4xl"
      />

      <HalftoneSection variant="ink" width="4xl" className="pb-14 pt-6">
        <ol className="mb-14 grid gap-8 md:grid-cols-3">
          {steps.map(({ Icon, title, text }, i) => (
            <li key={title} className="relative border-[3px] border-zinc-700 p-5 pt-7">
              <span
                className={`${display.className} absolute -left-3 -top-4 flex h-10 w-10 items-center justify-center border-[3px] border-black bg-yellow-300 text-xl text-black`}
              >
                {i + 1}
              </span>
              <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-zinc-100">
                <Icon className="h-5 w-5 text-orange-500" aria-hidden="true" />
                {title}
              </h2>
              <p className="text-base text-zinc-300">{text}</p>
            </li>
          ))}
        </ol>

        <ComicPanel fill="ink" shadow="orange" padding="lg" className="border-zinc-100">
          <h2 className={`${display.className} mb-6 text-4xl tracking-wide text-zinc-100`}>
            Request deletion
          </h2>
          <DataDeletionForm />
        </ComicPanel>
      </HalftoneSection>

      <HalftoneSection variant="paper" width="4xl" className="py-14">
        <div className="mx-auto max-w-3xl text-zinc-900">
          <h2 className={`${display.className} mb-2 flex items-center gap-3 text-4xl tracking-wide`}>
            <Shield className="h-8 w-8 text-orange-600" aria-hidden="true" />
            What we delete
          </h2>
          <p className="mb-8 text-lg">
            When you ask for deletion, we permanently remove:
          </p>
          <div className="mb-10 grid gap-8 md:grid-cols-2">
            {deleted.map(({ title, items }) => (
              <div key={title}>
                <h3 className="mb-3 text-xl font-bold">{title}</h3>
                <ul className="list-disc space-y-1 ps-6 text-lg">
                  {items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <CaptionBox tone="yellow" className="mb-10 w-full">
            <strong className="mb-2 block">Before you ask</strong>
            <ul className="list-disc space-y-1 ps-6 text-base font-medium normal-case">
              <li>Deletion is permanent and can&apos;t be undone.</li>
              <li>It can take up to 30 days.</li>
              <li>Some data may be kept where the law requires it.</li>
              <li>We&apos;ll email you when it&apos;s done.</li>
            </ul>
          </CaptionBox>

          <p className="text-lg">
            Questions? Email{" "}
            <a
              href={`mailto:${PRIVACY_EMAIL}`}
              className="font-bold text-orange-700 underline decoration-2 underline-offset-2 hover:text-black"
            >
              {PRIVACY_EMAIL}
            </a>{" "}
            or read our{" "}
            <Link
              href="/about?view=privacy"
              className="font-bold text-orange-700 underline decoration-2 underline-offset-2 hover:text-black"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </HalftoneSection>
    </div>
  );
};

export default DataDeletionPage;
