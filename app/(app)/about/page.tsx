"use client";

import {
  changesToPolicy,
  contactInfo,
  dataSecurity,
  howWeUseInfo,
  informationWeCollect,
  privacyPolicy,
  sharingInfo,
  termsOfService,
  yourRights,
} from "@/constants/terms-policies";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FileText } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import { HalftoneSection, display } from "@/components/ui/comic";
import { Suspense } from "react";

function InfoPageContent() {
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") === "privacy" ? "privacy" : "terms";

  const renderPrivacyPolicy = () => (
    <>
      <DocTitle title="Privacy Policy" date={`Last updated: ${new Date().toLocaleDateString()}`} />

      <DocSection title="Privacy Policy Overview">
        {privacyPolicy.map((policy, index) => (
          <p key={index}>{policy}</p>
        ))}
      </DocSection>

      <DocSection title={informationWeCollect.title}>
        {informationWeCollect.items.map((item, index) => (
          <div key={index}>
            <h3>{item.subTitle}</h3>
            <ul>
              {item.subItems.map((subItem, subIndex) => (
                <li key={subIndex}>{subItem}</li>
              ))}
            </ul>
          </div>
        ))}
      </DocSection>

      <DocSection title={howWeUseInfo.title}>
        <ul>
          {howWeUseInfo.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </DocSection>

      <DocSection title={sharingInfo.title}>
        <p>{sharingInfo.intro}</p>
        {sharingInfo.items.map((item, index) => (
          <div key={index}>
            <h3>{item.subTitle}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </DocSection>

      <DocSection title={dataSecurity.title}>
        <ul>
          {dataSecurity.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </DocSection>

      <DocSection title={yourRights.title}>
        <ul>
          {yourRights.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </DocSection>

      <DocSection title={changesToPolicy.title}>
        <p>{changesToPolicy.description}</p>
      </DocSection>

      <DocSection title={contactInfo.title}>
        <p>{contactInfo.description}</p>
        <ul>
          {contactInfo.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      </DocSection>
    </>
  );

  const renderTermsOfService = () => (
    <>
      <DocTitle
        title={termsOfService.title}
        date={`Effective date: ${new Date().toLocaleDateString()}`}
      />
      {termsOfService.sections.map((section, index) => (
        <DocSection key={index} title={section.title}>
          {section.content && <p>{section.content}</p>}
          {section.items && (
            <ul>
              {section.items.map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          )}
        </DocSection>
      ))}
    </>
  );

  const tabs = [
    { view: "terms", label: "Terms of Service" },
    { view: "privacy", label: "Privacy Policy" },
  ];

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={FileText}
        title="The fine print"
        description="How HatComics works, and what we do with your data."
        width="4xl"
        action={
          <nav aria-label="Documents" className="flex flex-wrap gap-2">
            {tabs.map(({ view, label }) => {
              const active = currentView === view;
              return (
                <Link
                  key={view}
                  href={`/about?view=${view}`}
                  aria-current={active ? "page" : undefined}
                  className={`${display.className} border-2 px-3 py-0.5 text-lg tracking-wide transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none ${
                    active
                      ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
                      : "border-zinc-600 text-zinc-200 hover:border-zinc-100 hover:text-white"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        }
      />

      <HalftoneSection variant="paper" width="4xl" className="py-14">
        <article className="comic-prose comic-prose-paper mx-auto max-w-3xl text-lg text-zinc-900">
          {currentView === "privacy" ? renderPrivacyPolicy() : renderTermsOfService()}
        </article>
      </HalftoneSection>
    </div>
  );
}

const DocTitle = ({ title, date }: { title: string; date: string }) => (
  <header className="mb-10 border-b-4 border-black pb-6">
    <h2 className={`${display.className} !mt-0 !text-5xl !font-normal tracking-wide`}>{title}</h2>
    <p className="!mb-0 text-base font-semibold text-zinc-600">{date}</p>
  </header>
);

const DocSection = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-10">
    <h2 className="first-letter:uppercase">{title}</h2>
    {children}
  </section>
);

export default function InfoPage() {
  return (
    <Suspense fallback={<PageLoadingSpinner />}>
      <InfoPageContent />
    </Suspense>
  );
}
