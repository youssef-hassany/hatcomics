import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClaimBadge from "@/components/badges/ClaimBadge";
import { HalftoneSection } from "@/components/ui/comic";
import { AVATAR_FRAMES } from "@/lib/avatar-frames";
import { getBadgeClaim } from "@/lib/badge-claims";
import { pageMetadata } from "@/lib/seo";
import { notFoundMetadata } from "@/lib/share";

type Props = { params: Promise<{ name: string }> };

const formatEnd = (date: Date) => {
  const part = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleString("en-US", { timeZone: "Africa/Cairo", ...options });
  return `${part({ month: "long", day: "numeric" })} at ${part({ hour: "numeric", minute: "2-digit" })} Cairo time`;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const claim = getBadgeClaim((await params).name);
  if (!claim) return notFoundMetadata("Badge");
  const { title } = AVATAR_FRAMES[claim.name];
  return pageMetadata({
    title: claim.onlyFor ? `${title} avatar frame` : `Claim the ${title} avatar frame`,
    description: claim.onlyFor
      ? `A one-of-a-kind HatComics avatar frame, reserved for @${claim.onlyFor}.`
      : `Get the ${title} frame for your HatComics avatar, free until ${formatEnd(claim.endsAt)}.`,
    noIndex: !!claim.onlyFor,
    path: `/badges/${claim.name}`,
  });
}

export default async function ClaimBadgePage({ params }: Props) {
  const claim = getBadgeClaim((await params).name);
  if (!claim) notFound();

  return (
    <HalftoneSection
      variant="ink"
      rule={false}
      className="flex min-h-[calc(100vh-4rem)] items-center py-12 [&>div]:w-full"
    >
      <ClaimBadge
        name={claim.name}
        endsAt={claim.endsAt.toISOString()}
        endsAtLabel={formatEnd(claim.endsAt)}
        onlyFor={claim.onlyFor}
      />
    </HalftoneSection>
  );
}
