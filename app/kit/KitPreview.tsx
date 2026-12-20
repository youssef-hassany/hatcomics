"use client";

import { useState } from "react";
import { Heart, Plus } from "lucide-react";
import {
  ComicBadge,
  ComicButton,
  ComicCoverCard,
  ComicInput,
  ComicNavbar,
  ComicPanel,
  ComicTextarea,
  CaptionBox,
  EmptyState,
  HalftoneSection,
  SectionHeading,
  SpeechBubble,
  Starburst,
  StarRating,
  display,
} from "@/components/ui/comic";
import { AvatarFrame } from "@/components/avatar-frames";
import { AVATAR_FRAMES, AVATAR_FRAME_NAMES } from "@/lib/avatar-frames";

/** Every kit component in one place. Rendered by app/kit/page.tsx in development only. */
export default function KitPreview() {
  const [rating, setRating] = useState(4);

  return (
    <div className="min-h-screen bg-[#101014]">
      <ComicNavbar
        logo={<span className="text-2xl font-bold text-orange-500">HatComics</span>}
        links={[
          { href: "/", label: "Home" },
          { href: "/kit", label: "Kit" },
        ]}
        actions={<ComicButton size="sm">Sign in</ComicButton>}
      />

      <HalftoneSection variant="ink" spacing="hero">
        <SectionHeading as="h1" size="hero" tilt subtitle="Every piece of the HatComics look, in one place.">
          The HatComics kit
        </SectionHeading>
        <div className="mt-10 flex flex-wrap gap-5">
          <ComicButton icon={<Plus className="w-6 h-6" />}>New post</ComicButton>
          <ComicButton variant="yellow">Yellow</ComicButton>
          <ComicButton variant="ink">Ink</ComicButton>
          <ComicButton variant="outline">Outline</ComicButton>
          <ComicButton variant="danger">Delete</ComicButton>
          <ComicButton size="sm" href="/about">
            Small link
          </ComicButton>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="paper">
        <SectionHeading variant="onPaper" subtitle="Panels, badges and cover cards on a light page.">
          Panels &amp; cards
        </SectionHeading>
        <div className="mt-10 grid md:grid-cols-3 gap-6">
          <ComicPanel fill="yellow">
            <h3 className={`${display.className} text-3xl tracking-wide mb-2`}>Yellow panel</h3>
            <p className="text-lg font-medium">Default shadow is ink, for light pages.</p>
          </ComicPanel>
          <ComicPanel fill="sky">
            <h3 className={`${display.className} text-3xl tracking-wide mb-2`}>Sky panel</h3>
            <ComicBadge>Superhero</ComicBadge> <ComicBadge tone="orange">Ongoing</ComicBadge>
          </ComicPanel>
          <ComicPanel fill="white">
            <StarRating value={rating} onChange={setRating} />
            <p className="text-lg font-medium mt-2">Click the stars to rate.</p>
          </ComicPanel>
        </div>
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          <ComicCoverCard onLight title="Batman: Year One" subtitle="DC Comics" imageSrc="/batman-year-one.jpg" rating={5} tags={["Crime"]} href="#" />
          <ComicCoverCard onLight title="Spawn" subtitle="Image Comics" imageSrc="/spawn.jpg" rating={4} tags={["Horror"]} href="#" />
          <ComicCoverCard onLight title="Ultimate Spider-Man" subtitle="Marvel" imageSrc="/ultimate-spider-man.webp" rating={5} tags={["Superhero"]} href="#" />
        </div>
      </HalftoneSection>

      <HalftoneSection variant="orange">
        <SectionHeading variant="onOrange" align="center">
          Bubbles &amp; captions
        </SectionHeading>
        <div className="mt-12 grid md:grid-cols-2 gap-10">
          <SpeechBubble tail="left" tilt="left">
            <p className="text-lg font-medium">“Best place to argue about who wins the fight.”</p>
          </SpeechBubble>
          <SpeechBubble tail="right" tone="yellow" tilt="right">
            <p className="text-lg font-medium">Yellow bubbles work for tips.</p>
          </SpeechBubble>
        </div>
        <div className="mt-12 flex flex-wrap gap-6 items-center">
          <CaptionBox tilt="left" size="sm">Meanwhile, at HatComics...</CaptionBox>
          <CaptionBox tone="white">A narration box for intros and notes.</CaptionBox>
          <Starburst tone="yellow">New!</Starburst>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="ink">
        <SectionHeading size="md">Forms &amp; empty states</SectionHeading>
        <div className="mt-10 grid md:grid-cols-2 gap-12">
          <div className="flex flex-col gap-6">
            <ComicInput label="Post title" placeholder="Why Year One still holds up" hint="Keep it short and specific." />
            <ComicInput label="Username" defaultValue="" error="Pick a username before continuing." />
            <ComicTextarea label="Your review" placeholder="What did you think?" />
            <ComicButton icon={<Heart className="w-6 h-6" />}>Publish review</ComicButton>
          </div>
          <EmptyState
            title="No posts yet"
            description="Nobody has posted here. Write the first review."
            action={<ComicButton variant="yellow">Write a post</ComicButton>}
          />
        </div>
      </HalftoneSection>

      {(["ink", "paper"] as const).map((variant) => (
        <HalftoneSection key={variant} variant={variant}>
          <SectionHeading size="md" variant={variant === "paper" ? "onPaper" : undefined}>
            Avatar frames
          </SectionHeading>
          {AVATAR_FRAME_NAMES.map((name) => (
            <div key={name} className="mt-28 flex flex-wrap items-center gap-24">
              <p className="w-32 text-lg font-bold">{AVATAR_FRAMES[name].title}</p>
              {["h-36 w-36", "h-28 w-28", "h-12 w-12", "h-10 w-10", "h-6 w-6"].map((size) => (
                <AvatarFrame key={size} frame={name}>
                  <img
                    src="/placeholder-avatar.png"
                    alt=""
                    className={`${size} rounded-full border-2 border-black bg-zinc-800 object-cover`}
                  />
                </AvatarFrame>
              ))}
            </div>
          ))}
        </HalftoneSection>
      ))}
    </div>
  );
}
