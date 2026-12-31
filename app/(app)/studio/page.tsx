import Image from "next/image";
import { BookOpen, Clapperboard, PenTool, type LucideIcon } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton, ComicPanel, HalftoneSection, display } from "@/components/ui/comic";

type Door = { title: string; href: string; action: string; image: string; alt: string; Icon: LucideIcon; points: string[] };

const DOORS: Door[] = [
  {
    title: "Make a comic",
    href: "/studio/creator",
    action: "Open the creator",
    image: "/studio/creator-example.webp",
    alt: "A comic page made in the creator: a hat blows away over Cairo and its owner runs after it",
    Icon: PenTool,
    points: [
      "Ready-made people, faces, bubbles, backgrounds and sound effects to put in your panels.",
      "Drawing tools that steady your lines, and mock-ups of heads and bodies to draw over.",
      "Save it as pictures, PDF or CBZ. Comics are kept in your browser.",
    ],
  },
  {
    title: "Read a comic",
    href: "/studio/reader",
    action: "Open the reader",
    image: "/studio/reader-example.webp",
    alt: "The reader showing one panel of a page, with the rest of the page dimmed",
    Icon: BookOpen,
    points: [
      "Opens CBZ and CBR files from your device, without uploading them.",
      "Page by page, or gliding from panel to panel. Right to left for manga.",
      "Reading music by mood, and it remembers where you stopped.",
    ],
  },
];

export default function StudioPage() {
  return (
    <>
      <PageHeader Icon={Clapperboard} title="HatComics Studio" description="Demo: make your own comic, or read one from your device. Both work in your browser, and nothing is uploaded." width="6xl" />
      <HalftoneSection variant="paper" width="6xl" className="py-14">
        <div className="grid gap-10 md:grid-cols-2">
          {DOORS.map(({ title, href, action, image, alt, Icon, points }) => (
            <ComicPanel key={href} as="section" padding="none" className="flex flex-col">
              <div className="relative aspect-[3/2] overflow-hidden border-b-4 border-black bg-zinc-900">
                <Image src={image} alt={alt} fill sizes="(min-width: 768px) 34rem, 100vw" className="object-cover object-top" priority />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h2 className={`${display.className} flex items-center gap-3 text-4xl leading-none tracking-wide`}>
                  <Icon className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
                  {title}
                </h2>
                <ul className="mb-7 mt-4 list-disc space-y-2 pl-5 text-lg font-medium text-zinc-800">
                  {points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <ComicButton href={href} className="mt-auto self-start">
                  {action}
                </ComicButton>
              </div>
            </ComicPanel>
          ))}
        </div>
      </HalftoneSection>
    </>
  );
}
