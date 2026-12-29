import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Bookmark, Coffee, List, Map, Newspaper, Star, Store } from "lucide-react";
import { getShelf } from "@/lib/landing";
import { FAQ_AR, faqJsonLd } from "@/lib/faq";
import { SITE_NAME, SITE_NAME_AR, pageMetadata } from "@/lib/seo";
import { ORGANIZATION_ID, WEBSITE_ID, absoluteUrl } from "@/lib/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import FaqSection from "@/components/landing/FaqSection";
import { CaptionBox, ComicButton, ComicPanel, HalftoneSection, SectionHeading } from "@/components/ui/comic";

/*
 * The Arabic landing page. Arabic searches ("موقع كوميكس عربي", "مراجعات
 * كوميكس") are matched against Arabic pages, so this is a real page in Arabic,
 * not a translation widget. It mirrors the English landing page (app/page.tsx);
 * keep the two in step when features change.
 */

const TITLE = `${SITE_NAME_AR} (${SITE_NAME}) | مراجعات كوميكس وترتيب قراءة وآراء القرّاء`;
const DESCRIPTION =
  "هات كوميكس: مجتمع عربي للكوميكس والقصص المصوّرة. صفحة لكل كوميك بقائمة الإصدارات، مراجعات بالنجوم، ترتيب قراءة خطوة بخطوة، قوائم، آراء سريعة ومقالات، بالعربي أو بالإنجليزي.";

const meta = pageMetadata({ title: TITLE, description: DESCRIPTION, path: "/ar", lang: "ar" });

export const metadata: Metadata = {
  ...meta,
  title: { absolute: TITLE },
  alternates: { canonical: "/ar", languages: { en: "/", ar: "/ar", "x-default": "/" } },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${absoluteUrl("/ar")}#page`,
      url: absoluteUrl("/ar"),
      name: TITLE,
      description: DESCRIPTION,
      inLanguage: "ar",
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": ORGANIZATION_ID },
    },
    faqJsonLd(FAQ_AR, "ar"),
  ],
};

type Fill = "yellow" | "white" | "sky" | "orange";

/** Same features as the English page, every one shipped. */
const features: { Icon: typeof Star; title: string; text: string; details: string[]; fill: Fill; span?: string }[] = [
  {
    Icon: BookOpen,
    title: "مكتبة الكوميكس",
    text: "لكل كوميك صفحته الخاصة، فيها كل ما تحتاج معرفته قبل أن تبدأ.",
    details: [
      "الناشر والكتّاب والشخصيات وعدد الأعداد",
      "وسوم مثل: مناسب للمبتدئين، مستقل، رواية مصوّرة، مستمر",
      "قوائم الإصدارات: أعداد ومجلدات وTPB وأومنيبس، بالأغلفة والتواريخ",
      "روابط القراءة ومتوسط تقييم المجتمع",
    ],
    fill: "yellow",
    span: "lg:col-span-2",
  },
  {
    Icon: Star,
    title: "المراجعات",
    text: "قيّم الكوميك من 5 نجوم (أنصاف النجوم محسوبة) وقل لماذا.",
    details: ["علّم الحرق حتى لا تفسد القصة على أحد", "القرّاء يعجبون بها ويعلّقون عليها"],
    fill: "white",
  },
  {
    Icon: Coffee,
    title: "آراء الكوميكس",
    text: "لكل كوميك صفحة لآرائك السريعة أثناء القراءة.",
    details: ["أرفق حتى 4 صور", "الحرق يبقى مموّهًا حتى يُضغط عليه"],
    fill: "sky",
  },
  {
    Icon: Map,
    title: "خرائط القراءة",
    text: "ترتيب القراءة خطوة بخطوة. الإجابة عن سؤال «من أين أبدأ مع X-Men؟»",
    details: [
      "ملاحظة عند كل محطة تشرح سبب وجودها",
      "ابنِها من المكتبة أو من قاعدة بيانات Comic Vine",
      "احفظها مسودة حتى تجهز للنشر",
    ],
    fill: "orange",
    span: "lg:col-span-2",
  },
  {
    Icon: List,
    title: "القوائم",
    text: "مفضلات وتصنيفات وترشيحات: اجمع الكوميكس حول أي فكرة.",
    details: ["القوائم المرقّمة تحصل على منصة لأفضل 3"],
    fill: "white",
  },
  {
    Icon: Newspaper,
    title: "المقالات والسلاسل",
    text: "اكتب مقالًا كاملًا بالصور، أو قسّمه إلى سلسلة من عدة أجزاء.",
    details: ["احفظ المسودة وأكملها لاحقًا", "احفظ منشورات الآخرين في المفضلة"],
    fill: "yellow",
  },
  {
    Icon: Bookmark,
    title: "قائمة القراءة",
    text: "احفظ الكوميكس التي تريد قراءتها. تظهر في ملفك الشخصي ليراها أصدقاؤك.",
    details: [],
    fill: "sky",
  },
];

const linkClass =
  "font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300";

export default async function ArabicLandingPage() {
  const shelf = await getShelf();

  return (
    <div
      lang="ar"
      dir="rtl"
      className={`ar-page min-h-screen overflow-x-hidden bg-[#101014] text-zinc-100`}
    >
      <JsonLd data={structuredData} />

      {/* Hero */}
      <HalftoneSection variant="ink" width="7xl" spacing="hero">
        <div className="max-w-3xl">
          <SectionHeading as="h1" size="hero" tilt>
            اكتشف الكوميك القادم. وناقش آخر ما قرأت.
          </SectionHeading>
          <CaptionBox className="my-8 max-w-xl">
            هات كوميكس مكتبة كوميكس حولها مجتمع من القرّاء. ابحث عن سلسلة، واقرأ مراجعات من
            أنهوها، واتبع ترتيب القراءة، وشارك رأيك، بالعربي أو بالإنجليزي.
          </CaptionBox>
          <div className="flex flex-col gap-5 sm:flex-row">
            <ComicButton href="/sign-up" className="ar-display" icon={<ArrowLeft className="h-6 w-6" />}>
              أنشئ حسابًا مجانيًا
            </ComicButton>
            <ComicButton variant="outline" href="#features" className="ar-display">
              شاهد ما بالداخل
            </ComicButton>
          </div>
          <p className="mt-6 text-base text-zinc-400">
            عندك حساب؟{" "}
            <Link href="/sign-in" className={linkClass}>
              سجّل الدخول
            </Link>
            <span aria-hidden="true"> · </span>
            <Link href="/" lang="en" hrefLang="en" dir="ltr" className={linkClass}>
              English
            </Link>
          </p>
        </div>
      </HalftoneSection>

      {/* Features */}
      <HalftoneSection variant="paper" id="features">
        <SectionHeading variant="onPaper" subtitle="كل ما يمكنك فعله على هات كوميكس اليوم.">
          ماذا ستجد هنا
        </SectionHeading>
        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ Icon, title, text, details, fill, span }) => (
            <ComicPanel key={title} fill={fill} className={`flex flex-col ${span ?? ""}`}>
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-3xl">{title}</h3>
              </div>
              <p className="text-lg font-semibold leading-relaxed">{text}</p>
              {details.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 ps-6 text-base font-medium leading-relaxed">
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
          <SectionHeading subtitle="من أكثر الكوميكس مراجعةً على هات كوميكس. افتح أيًّا منها بدون حساب.">
            على الرفّ الآن
          </SectionHeading>
          <Link
            href="/browse"
            className="mt-6 inline-flex items-center gap-2 text-lg font-bold text-orange-500 underline decoration-2 underline-offset-4 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
          >
            تصفّح المكتبة كاملة حسب الناشر والشخصية
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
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
                    className="aspect-[2/3] w-full border-4 border-zinc-100 object-cover shadow-[-5px_5px_0_0_#ea580c] transition-transform group-hover:rotate-1 group-hover:-translate-y-1 motion-reduce:transition-none"
                  />
                  <h3
                    dir="auto"
                    className="mt-3 line-clamp-2 text-xl leading-tight text-zinc-100 group-hover:text-yellow-300"
                  >
                    {comic.name}
                  </h3>
                  <p className="text-sm font-semibold text-zinc-400">
                    {comic.averageRating != null && (
                      <span className="text-yellow-300">★ {comic.averageRating.toFixed(1)}</span>
                    )}
                    {comic.averageRating != null && " · "}
                    {comic.totalReviews === 0 ? "لا مراجعات بعد" : `المراجعات: ${comic.totalReviews}`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </HalftoneSection>
      )}

      {/* Community */}
      <HalftoneSection variant="orange" id="community">
        <SectionHeading
          variant="onOrange"
          align="center"
          subtitle="هات كوميكس مبني لمجتمع الكوميكس العربي. من المعجبين، إلى المعجبين."
        >
          انضم إلى المجتمع
        </SectionHeading>
        <div className="mt-12 flex flex-col items-center gap-6">
          <ComicButton href="/sign-up" variant="ink" className="ar-display" icon={<ArrowLeft className="h-6 w-6" />}>
            انضم إلى المجتمع
          </ComicButton>
          <Link
            href="/community"
            className="inline-flex items-center gap-2 text-lg font-bold text-black underline decoration-2 underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-black"
          >
            <Store className="h-5 w-5" aria-hidden="true" />
            تعرّف على المشهد: متاجر الكوميكس وصنّاع المحتوى والمترجمون
          </Link>
        </div>
      </HalftoneSection>

      <FaqSection title="أسئلة وأجوبة" subtitle="ما يسأله الناس قبل الانضمام." faqs={FAQ_AR} lang="ar" />

      {/* Final call */}
      <HalftoneSection variant="ink" width="4xl" spacing="hero">
        <div className="text-center">
          <SectionHeading
            as="h2"
            size="hero"
            align="center"
            subtitle="مجاني. أنشئ حسابك وانشر أول مراجعة في دقيقة."
          >
            مكانك محجوز
          </SectionHeading>
          <div className="mt-10 flex justify-center">
            <ComicButton href="/sign-up" className="ar-display">
              أنشئ حسابًا مجانيًا
            </ComicButton>
          </div>
        </div>
      </HalftoneSection>

      <footer className="bg-black px-6 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 md:flex-row">
          <Image src="/hatcomics-logo.png" width={80} height={80} className="h-20 w-20" alt="هات كوميكس" />
          <nav aria-label="روابط الموقع" className="flex flex-wrap justify-center gap-6 text-lg text-zinc-400">
            <Link href="/" lang="en" hrefLang="en" className="transition-colors hover:text-orange-500">
              English
            </Link>
            <Link href="/browse" className="transition-colors hover:text-orange-500">تصفّح الكوميكس</Link>
            <Link href="/community" className="transition-colors hover:text-orange-500">المجتمع</Link>
            <Link href="/about?view=privacy" className="transition-colors hover:text-orange-500">الخصوصية</Link>
            <Link href="/about?view=terms" className="transition-colors hover:text-orange-500">الشروط</Link>
            <a href="mailto:hatcomicsorg@gmail.com" className="transition-colors hover:text-orange-500">تواصل معنا</a>
          </nav>
        </div>
        <p dir="ltr" className="mt-8 text-center text-zinc-500">© 2025 HatComics.</p>
      </footer>
    </div>
  );
}
