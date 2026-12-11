import React from "react";
import {
  BadgeCheck,
  ExternalLink,
  Languages,
  MessageCircle,
  ShoppingBag,
  Users,
} from "lucide-react";
import { communityAccounts } from "@/constants/community-accounts";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection, display } from "@/components/ui/comic";
import { sectionMetadata } from "@/lib/seo";

export const metadata = sectionMetadata("community");

type AccountType = "content_creator" | "translator" | "social_media" | "store";
type Account = (typeof communityAccounts)[number];

const groups: { type: AccountType; label: string; Icon: typeof Users; blurb: string }[] = [
  { type: "store", label: "Stores", Icon: ShoppingBag, blurb: "Where to buy comics, manga and collectibles." },
  { type: "content_creator", label: "Content creators", Icon: Users, blurb: "Reviews, explainers and comic talk." },
  { type: "translator", label: "Translators", Icon: Languages, blurb: "Bringing comics to Arabic readers." },
  { type: "social_media", label: "Social media", Icon: MessageCircle, blurb: "Pages and groups worth following." },
];

const AccountCard = ({ account }: { account: Account }) => (
  <li className="flex flex-col border-4 border-zinc-100 bg-zinc-900 p-5 shadow-[6px_6px_0_0_#ea580c]">
    <div className="mb-4 flex items-center gap-3">
      <img
        src={account.avatar}
        alt=""
        className="h-14 w-14 shrink-0 border-[3px] border-black object-cover"
      />
      <div className="min-w-0">
        <h3
          className={`${display.className} flex items-center gap-1.5 text-2xl leading-tight tracking-wide text-zinc-100`}
        >
          <span className="truncate">{account.name}</span>
          {account.verified && (
            <BadgeCheck className="h-5 w-5 shrink-0 text-yellow-300" aria-label="Verified" />
          )}
        </h3>
        <p className="text-sm font-semibold text-zinc-400">
          {account.platform}
          {account.followers && ` · ${account.followers} followers`}
        </p>
      </div>
    </div>

    <p dir="auto" className="mb-5 text-base leading-relaxed text-zinc-300">
      {account.description}
    </p>

    <a
      href={account.link}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-auto inline-flex w-fit items-center gap-1 text-base font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
    >
      Visit on {account.platform}
      <ExternalLink className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  </li>
);

const CommunityPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Users}
        title="Community"
        description="The stores, creators, translators and pages that keep the Arab comics scene going."
      />

      <HalftoneSection variant="ink" width="7xl" className="pb-16 pt-6">
        <nav aria-label="Jump to a group" className="mb-12 flex flex-wrap gap-3">
          {groups.map(({ type, label, Icon }) => (
            <a
              key={type}
              href={`#${type}`}
              className={`${display.className} inline-flex items-center gap-2 border-2 border-zinc-600 px-3 py-0.5 text-lg tracking-wide text-zinc-200 transition-colors hover:border-zinc-100 hover:text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              <span className="text-orange-500">
                {communityAccounts.filter((a) => a.type === type).length}
              </span>
            </a>
          ))}
        </nav>

        <div className="space-y-16">
          {groups.map(({ type, label, Icon, blurb }) => {
            const accounts = communityAccounts.filter((a) => a.type === type);
            if (accounts.length === 0) return null;
            return (
              <section key={type} id={type} className="scroll-mt-24">
                <h2
                  className={`${display.className} flex items-center gap-3 text-4xl tracking-wide text-zinc-100`}
                >
                  <Icon className="h-7 w-7 text-orange-500" aria-hidden="true" />
                  {label}
                </h2>
                <p className="mb-8 mt-1 text-lg text-zinc-400">{blurb}</p>
                <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                  {accounts.map((account) => (
                    <AccountCard key={account.id} account={account} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default CommunityPage;
