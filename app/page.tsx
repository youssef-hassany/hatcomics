import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  Coffee,
  Flag,
  List,
  Map,
  Newspaper,
  Star,
  Store,
  UserPlus,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { TIER_LISTS } from "@/lib/tier-lists";
import HeroCovers from "@/components/landing/HeroCovers";
import {
  CaptionBox,
  ComicButton,
  ComicPanel,
  HalftoneSection,
  SectionHeading,
  SpeechBubble,
  display,
} from "@/components/ui/comic";

type Fill = "yellow" | "white" | "sky" | "orange";

/** What a reader can actually do here. Every claim maps to a shipped feature. */
const features: {
  Icon: typeof Star;
  title: string;
  text: string;
  details: string[];
  fill: Fill;
  span?: string;
}[] = [
  {
    Icon: BookOpen,
    title: "Comic library",
    text: "Every comic gets its own page with everything you need before you start it.",
    details: [
      "Publisher, writers, characters and issue count",
      "Tags like Beginner friendly, Indie, Graphic novel and Ongoing",
      "Release lists: issues, volumes, TPBs and omnibuses, with covers and dates",
      "Where-to-read links and the community's average rating",
    ],
    fill: "yellow",
    span: "lg:col-span-2",
  },
  {
    Icon: Star,
    title: "Reviews",
    text: "Rate a comic out of 5 (half stars count) and say why.",
    details: ["Mark spoilers so nobody gets burned", "Readers can like and comment"],
    fill: "white",
  },
  {
    Icon: Coffee,
    title: "Book clubs",
    text: "Each comic has its own book club for quick thoughts while you read.",
    details: ["Attach up to 4 images", "Spoilers stay blurred until tapped"],
    fill: "sky",
  },
  {
    Icon: Map,
    title: "Roadmaps",
    text: "Reading orders, step by step. The answer to “where do I start with X-Men?”",
    details: [
      "A note on every stop explaining why it's there",
      "Build them from the library or from Comic Vine's database",
      "Keep it as a draft until it's ready to post",
    ],
    fill: "orange",
    span: "lg:col-span-2",
  },
  {
    Icon: List,
    title: "Lists",
    text: "Favourites, rankings, recommendations: collect comics around any idea.",
    details: ["Numbered lists get a top-3 podium"],
    fill: "white",
  },
  {
    Icon: Newspaper,
    title: "Posts & threads",
    text: "Write a full article with images, or break it into a multi-part thread.",
    details: ["Save drafts and finish later", "Bookmark other people's posts"],
    fill: "yellow",
  },
  {
    Icon: Bookmark,
    title: "Readlist",
    text: "Save comics you want to read. It's on your profile, so friends can see it too.",
    details: [],
    fill: "sky",
  },
];

const pointRules = [
  { label: "Write a review", points: 2 },
  { label: "Share a book club thought", points: 5 },
  { label: "Publish a post", points: 5 },
  { label: "Post a roadmap", points: 10 },
];

/** Most-reviewed comics with covers. Cached for an hour; empty if the DB is unreachable. */
const getShelf = unstable_cache(
  async () => {
    try {
      return await prisma.comic.findMany({
        where: { image: { not: null } },
        orderBy: [{ totalReviews: "desc" }, { averageRating: "desc" }],
        take: 6,
        select: { id: true, name: true, image: true, publisher: true, totalReviews: true, averageRating: true },
      });
    } catch (error) {
      console.error("Landing shelf query failed:", error);
      return [];
    }
  },
  ["landing-shelf"],
  { revalidate: 3600 }
);

export default async function LandingPage() {
  const shelf = await getShelf();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#101014] text-zinc-100">
      {/* Hero */}
      <HalftoneSection variant="ink" width="7xl" spacing="hero">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <div>
            <SectionHeading as="h1" size="hero" tilt>
              Find your next comic. Talk about the last one.
            </SectionHeading>
            <CaptionBox className="my-8 max-w-xl">
              HatComics is a comic library with a community around it. Look up a series, read
              reviews from people who finished it, follow reading orders, and share your own
              take, in Arabic or English.
            </CaptionBox>
            <div className="flex flex-col gap-5 sm:flex-row">
              <SignUpButton>
                <ComicButton icon={<ArrowRight className="h-6 w-6" />}>Create free account</ComicButton>
              </SignUpButton>
              <ComicButton variant="outline" href="#features">
                See what&apos;s inside
              </ComicButton>
            </div>
            <p className="mt-6 text-base text-zinc-400">
              Already a member?{" "}
              <SignInButton>
                <button
                  type="button"
                  className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
                >
                  Sign in
                </button>
              </SignInButton>
            </p>
          </div>
          <HeroCovers />
        </div>
      </HalftoneSection>

      {/* Features */}
      <HalftoneSection variant="paper" id="features">
        <SectionHeading
          variant="onPaper"
          subtitle="Here's everything you can do on HatComics today."
        >
          What&apos;s inside
        </SectionHeading>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ Icon, title, text, details, fill, span }) => (
            <ComicPanel key={title} fill={fill} className={`flex flex-col ${span ?? ""}`}>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className={`${display.className} text-4xl tracking-wide`}>{title}</h3>
              </div>
              <p className="text-lg font-semibold leading-snug">{text}</p>
              {details.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 ps-6 text-base font-medium leading-snug">
                  {details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
            </ComicPanel>
          ))}
        </div>
      </HalftoneSection>

      {/* Real comics from the library */}
      {shelf.length > 0 && (
        <HalftoneSection variant="ink" width="7xl">
          <SectionHeading subtitle="Some of the most-reviewed comics on HatComics. Open any of them, no account needed.">
            Already on the shelf
          </SectionHeading>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-6">
            {shelf.map((comic) => (
              <li key={comic.id}>
                <Link
                  href={`/comics/${comic.id}`}
                  className="group block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
                >
                  <img
                    src={comic.image!}
                    alt=""
                    loading="lazy"
                    className="aspect-[2/3] w-full border-4 border-zinc-100 object-cover shadow-[5px_5px_0_0_#ea580c] transition-transform group-hover:-rotate-1 group-hover:-translate-y-1 motion-reduce:transition-none"
                  />
                  <h3
                    dir="auto"
                    className={`${display.className} mt-3 line-clamp-2 text-xl leading-tight tracking-wide text-zinc-100 group-hover:text-yellow-300`}
                  >
                    {comic.name}
                  </h3>
                  <p className="text-sm font-semibold text-zinc-400">
                    {comic.averageRating != null && (
                      <span className="text-yellow-300">★ {comic.averageRating.toFixed(1)}</span>
                    )}
                    {comic.averageRating != null && " · "}
                    {comic.totalReviews} review{comic.totalReviews === 1 ? "" : "s"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </HalftoneSection>
      )}

      {/* Points & ranks */}
      <HalftoneSection variant="yellow" width="7xl">
        <SectionHeading
          variant="onPaper"
          subtitle="Everything you add earns points. Points move you up ten ranks, and the top readers make the leaderboard."
        >
          Earn your rank
        </SectionHeading>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_2fr]">
          <ComicPanel fill="white" className="text-black">
            <h3 className={`${display.className} mb-4 text-3xl tracking-wide`}>How to earn points</h3>
            <ul className="space-y-3">
              {pointRules.map(({ label, points }) => (
                <li key={label} className="flex items-center justify-between gap-4 border-b-2 border-dashed border-zinc-300 pb-2 text-lg font-semibold">
                  {label}
                  <span className={`${display.className} border-2 border-black bg-yellow-300 px-2 text-xl`}>
                    +{points}
                  </span>
                </li>
              ))}
            </ul>
          </ComicPanel>

          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Ranks, lowest to highest">
            {TIER_LISTS.map((tier, i) => {
              const RankIcon = tier.icon;
              const top = i === TIER_LISTS.length - 1;
              return (
                <li
                  key={tier.id}
                  className={`flex flex-col items-center border-[3px] border-black p-3 text-center ${
                    top ? "bg-black text-yellow-300" : "bg-white text-black"
                  }`}
                >
                  <RankIcon className="mb-1 h-6 w-6" aria-hidden="true" />
                  <span className={`${display.className} text-xl leading-tight tracking-wide`}>{tier.name}</span>
                  <span className="text-sm font-bold opacity-70">{tier.minPoints.toLocaleString()} pts</span>
                </li>
              );
            })}
          </ol>
        </div>
      </HalftoneSection>

      {/* Community */}
      <HalftoneSection variant="orange" id="community">
        <SectionHeading
          variant="onOrange"
          align="center"
          subtitle="HatComics is built for the Arab comics scene. Built by fans, for fans."
        >
          Join the community
        </SectionHeading>
        <div className="mb-16 mt-14 grid gap-10 md:grid-cols-3">
          <SpeechBubble tail="left" tilt="left">
            <UserPlus className="mb-2 h-8 w-8 text-orange-600" aria-hidden="true" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Follow readers</h3>
            <p className="text-lg font-medium leading-snug">
              Found someone with great taste? Follow them and keep up with their reviews, posts and readlist.
            </p>
          </SpeechBubble>
          <SpeechBubble tail="center" tilt="right">
            <Bell className="mb-2 h-8 w-8 text-orange-600" aria-hidden="true" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Get notified</h3>
            <p className="text-lg font-medium leading-snug">
              See when people like, comment on or reply to what you shared.
            </p>
          </SpeechBubble>
          <SpeechBubble tail="right" tilt="left">
            <Flag className="mb-2 h-8 w-8 text-orange-600" aria-hidden="true" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Moderated</h3>
            <p className="text-lg font-medium leading-snug">
              Spot something that crosses the line? Report it and a moderator takes a look.
            </p>
          </SpeechBubble>
        </div>
        <div className="flex flex-col items-center gap-6">
          <SignUpButton>
            <ComicButton variant="ink" icon={<ArrowRight className="h-6 w-6" />}>
              Join the community
            </ComicButton>
          </SignUpButton>
          <Link
            href="/community"
            className="inline-flex items-center gap-2 text-lg font-bold text-black underline decoration-2 underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-black"
          >
            <Store className="h-5 w-5" aria-hidden="true" />
            Meet the scene: comic stores, creators and translators
          </Link>
        </div>
      </HalftoneSection>

      {/* Final call */}
      <HalftoneSection variant="ink" width="4xl" spacing="hero">
        <div className="text-center">
          <CaptionBox size="sm" tilt="left" className="mb-8 inline-block">
            Meanwhile, at HatComics...
          </CaptionBox>
          <SectionHeading
            as="h2"
            size="hero"
            align="center"
            subtitle="It's free. Make an account and post your first review in a minute."
          >
            Pull up a chair
          </SectionHeading>
          <div className="mt-10 flex justify-center">
            <SignUpButton>
              <ComicButton>Create free account</ComicButton>
            </SignUpButton>
          </div>
        </div>
      </HalftoneSection>

      <footer className="bg-black px-6 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
          <Image src="/hatcomics-logo.png" width={80} height={80} className="h-20 w-20" alt="HatComics" />
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-6 text-lg text-zinc-400">
            <Link href="/community" className="transition-colors hover:text-orange-500">Community</Link>
            <Link href="/about?view=privacy" className="transition-colors hover:text-orange-500">Privacy</Link>
            <Link href="/about?view=terms" className="transition-colors hover:text-orange-500">Terms</Link>
            <a href="mailto:hatcomicsorg@gmail.com" className="transition-colors hover:text-orange-500">Contact</a>
          </nav>
        </div>
        <p className="mt-8 text-center text-zinc-500">© 2025 HatComics.</p>
      </footer>
    </div>
  );
}
