"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, BookOpen, Globe, Heart, Pen, Shield, Star, Users, Zap } from "lucide-react";
import {
  CaptionBox,
  ComicButton,
  ComicPanel,
  HalftoneSection,
  SectionHeading,
  SpeechBubble,
  Starburst,
  display,
} from "@/components/ui/comic";

const features = [
  { icon: <Pen />, title: "Write & Share", text: "Post about the books you love, from a long review to a quick reaction to this week's issue.", fill: "yellow" as const, span: "lg:col-span-2" },
  { icon: <Star />, title: "Rate & Review", text: "Rate what you read and help someone else pick their next one.", fill: "white" as const, span: "" },
  { icon: <Users />, title: "Connect", text: "Follow readers with your taste and see what they're reading.", fill: "sky" as const, span: "" },
  { icon: <BookOpen />, title: "Discover", text: "Find new titles and keep a reading list so nothing slips past you.", fill: "orange" as const, span: "lg:col-span-2" },
];

const covers = [
  { src: "/ultimate-spider-man.webp", alt: "Ultimate Spider-Man Comic Cover", pos: ["translate-x-2 rotate-3 z-30", "-translate-x-24 -rotate-12 z-10"] },
  { src: "/batman-year-one.jpg", alt: "Batman Year One Comic Cover", pos: ["z-20", "z-30"] },
  { src: "/spawn.jpg", alt: "Spawn Comic Cover", pos: ["-translate-x-2 -rotate-3 z-10", "translate-x-24 rotate-12 z-10"] },
];

export default function LandingPage() {
  const [fanned, setFanned] = useState(false);

  return (
    <div className="min-h-screen bg-[#101014] text-zinc-100 overflow-x-hidden">
      <HalftoneSection variant="ink" width="7xl" spacing="hero">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <SectionHeading as="h1" size="hero" tilt>
              Your ultimate comic universe
            </SectionHeading>
            <CaptionBox className="max-w-xl my-8">
              Write reviews, rate what you read, and find your next favorite series through
              people who actually read comics. Built by fans, for fans.
            </CaptionBox>
            <SignUpButton>
              <ComicButton icon={<ArrowRight className="w-6 h-6" />}>Start your journey</ComicButton>
            </SignUpButton>
          </div>

          <div
            className="relative h-96 flex items-center justify-center cursor-pointer"
            onMouseEnter={() => setFanned(true)}
            onMouseLeave={() => setFanned(false)}
            onClick={() => setFanned((v) => !v)}
          >
            {covers.map((c) => (
              <div
                key={c.src}
                className={`absolute w-40 h-60 border-[3px] border-zinc-100 bg-zinc-100 shadow-[6px_6px_0_0_#ea580c] transition-all duration-500 ease-out motion-reduce:transition-none ${c.pos[fanned ? 1 : 0]}`}
              >
                <Image src={c.src} alt={c.alt} width={160} height={240} className="w-full h-full object-cover" priority />
              </div>
            ))}
            <Starburst className="absolute -top-2 right-2 sm:right-10 z-40">
              Free<br />to join!
            </Starburst>
            <CaptionBox tone="ink" size="sm" className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap">
              Hover or tap the covers
            </CaptionBox>
          </div>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="paper" id="features">
        <SectionHeading variant="onPaper" subtitle="From detailed reviews to following fellow fans, here's what you can do on HatComics.">
          Read it. Rate it. Talk about it.
        </SectionHeading>
        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <ComicPanel key={f.title} fill={f.fill} className={`${f.span} flex flex-col justify-between min-h-[220px]`}>
              <div>
                <div className="w-12 h-12 bg-black text-white rounded-full flex items-center justify-center mb-4 [&>svg]:w-6 [&>svg]:h-6">
                  {f.icon}
                </div>
                <h3 className={`${display.className} text-4xl tracking-wide mb-2`}>{f.title}</h3>
              </div>
              <p className="text-lg font-medium leading-snug">{f.text}</p>
            </ComicPanel>
          ))}
        </div>
      </HalftoneSection>

      <HalftoneSection variant="orange" id="community">
        <SectionHeading variant="onOrange" align="center" subtitle="Share what you're reading, find new stories, and argue about who wins the fight.">
          Join the community
        </SectionHeading>
        <div className="mt-14 mb-16 grid md:grid-cols-3 gap-10">
          <SpeechBubble tail="left" tilt="left">
            <Shield className="w-8 h-8 text-green-700 mb-2" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Moderated</h3>
            <p className="text-lg font-medium leading-snug">Discussions stay respectful, whatever you&apos;re a fan of.</p>
          </SpeechBubble>
          <SpeechBubble tail="center" tilt="right">
            <Zap className="w-8 h-8 text-yellow-600 mb-2" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Works everywhere</h3>
            <p className="text-lg font-medium leading-snug">Phone, tablet or desktop, it loads fast and stays out of your way.</p>
          </SpeechBubble>
          <SpeechBubble tail="right" tilt="left">
            <Globe className="w-8 h-8 text-orange-600 mb-2" />
            <h3 className={`${display.className} text-3xl tracking-wide`}>Worldwide</h3>
            <p className="text-lg font-medium leading-snug">Readers from all over the world are already talking comics.</p>
          </SpeechBubble>
        </div>
        <div className="text-center">
          <SignUpButton>
            <ComicButton variant="ink" icon={<Heart className="w-6 h-6" />}>Join the community</ComicButton>
          </SignUpButton>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="ink" width="4xl" spacing="hero">
        <div className="text-center">
          <CaptionBox size="sm" tilt="left" className="inline-block mb-8">Meanwhile, at HatComics...</CaptionBox>
          <SectionHeading as="h2" size="hero" align="center" subtitle="HatComics is where comic fans come to talk about what they're reading. Make an account and post your first review.">
            Ready to start your comic journey?
          </SectionHeading>
          <div className="mt-10 flex flex-col sm:flex-row gap-5 justify-center">
            <SignUpButton>
              <ComicButton>Create free account</ComicButton>
            </SignUpButton>
            <ComicButton variant="outline" href="/about">Learn more</ComicButton>
          </div>
        </div>
      </HalftoneSection>

      <footer className="px-6 py-12 bg-black">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <Image src="/hatcomics-logo.png" width={80} height={80} className="w-20 h-20" alt="HatComics" />
          <div className="flex space-x-6 text-zinc-400 text-lg">
            <Link href="/about?view=privacy" className="hover:text-orange-500 transition-colors">Privacy</Link>
            <Link href="/about?view=terms" className="hover:text-orange-500 transition-colors">Terms</Link>
            <a href="mailto:hatcomicsorg@gmail.com" className="hover:text-orange-500 transition-colors">Contact</a>
          </div>
        </div>
        <p className="text-center text-zinc-500 mt-8">© 2025 HatComics.</p>
      </footer>
    </div>
  );
}
