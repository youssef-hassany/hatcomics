/*
 * Questions people ask search engines and AI assistants, answered with what
 * HatComics actually does. Shown on the landing pages and sent as FAQPage
 * structured data, so the visible text and the markup always match.
 * Check each answer against the code before changing it.
 */

export type Faq = { q: string; a: string };

export const FAQ_EN: Faq[] = [
  {
    q: "What is HatComics?",
    a: "HatComics (هات كوميكس) is a free comic book community website for readers who write in Arabic or English. Every comic has its own page with release lists, star reviews, comic thoughts and where-to-read links, and members publish reading-order roadmaps, lists, posts and threads.",
  },
  {
    q: "Is there a comic book community for Arabic readers?",
    a: "Yes. HatComics is built for the Arab comics scene: reviews, posts, roadmaps and comic thoughts can be written in Arabic or English, and Arabic text is shown right to left. The Community page lists Arab comic stores, content creators and translators.",
  },
  {
    q: "Where do I start reading a comic character or series?",
    a: "Open a roadmap on HatComics. Roadmaps are step-by-step reading orders made by members, with a note on every stop explaining why it's there, built from the HatComics library or from Comic Vine's database.",
  },
  {
    q: "Do I need an account to read reviews?",
    a: "No. Comic pages, reviews, roadmaps, lists, posts and comic thoughts open without an account. You need a free account to write, like, comment, follow readers or keep a readlist.",
  },
  {
    q: "How do reviews work?",
    a: "You rate a comic, or a single issue or volume of it, from half a star to 5 stars and say why. Reviews with spoilers are marked so readers can skip them, and other members can like and comment on them.",
  },
  {
    q: "Can I read comics on HatComics?",
    a: "HatComics doesn't host comics. The reader in its Studio opens your own CBZ and CBR files in the browser, page by page or panel by panel, without uploading them.",
  },
  {
    q: "How do points and ranks work?",
    a: "Members earn points for what they add: 2 for a review, 5 for a comic thought, 5 for a post and 10 for a roadmap. Points move you up the ranks, and the top readers appear on the leaderboard.",
  },
];

export const FAQ_AR: Faq[] = [
  {
    q: "ما هو هات كوميكس؟",
    a: "هات كوميكس (HatComics) موقع مجاني لمجتمع قرّاء الكوميكس والقصص المصوّرة، بالعربي أو بالإنجليزي. لكل كوميك صفحة فيها قائمة الإصدارات ومراجعات بالنجوم وآراء القرّاء وروابط القراءة، والأعضاء ينشرون ترتيب قراءة خطوة بخطوة وقوائم ومقالات وسلاسل منشورات.",
  },
  {
    q: "هل يوجد موقع عربي لمراجعات الكوميكس؟",
    a: "نعم. هات كوميكس مبني لمجتمع الكوميكس العربي: تكتب مراجعتك أو مقالك أو ترتيب القراءة بالعربي أو بالإنجليزي، والنص العربي يظهر من اليمين لليسار. وصفحة المجتمع تجمع متاجر الكوميكس العربية وصنّاع المحتوى والمترجمين.",
  },
  {
    q: "من أين أبدأ قراءة شخصية أو سلسلة كوميكس؟",
    a: "افتح خارطة قراءة (Roadmap) على هات كوميكس. الخرائط ترتيب قراءة خطوة بخطوة يكتبه الأعضاء، مع ملاحظة عند كل محطة تشرح سبب وجودها، ويمكن بناؤها من مكتبة هات كوميكس أو من قاعدة بيانات Comic Vine.",
  },
  {
    q: "هل أحتاج إلى حساب لقراءة المراجعات؟",
    a: "لا. صفحات الكوميكس والمراجعات وخرائط القراءة والقوائم والمقالات وآراء الكوميكس تفتح بدون حساب. تحتاج إلى حساب مجاني لتكتب أو تعجب أو تعلّق أو تتابع القرّاء أو تحفظ قائمة قراءتك.",
  },
  {
    q: "كيف تعمل المراجعات؟",
    a: "تقيّم الكوميك كله، أو عددًا أو مجلدًا منه، من نصف نجمة إلى 5 نجوم وتكتب رأيك. المراجعات التي فيها حرق للأحداث تُعلَّم حتى يتخطاها من لم يقرأ بعد، ويمكن للأعضاء الإعجاب بها والتعليق عليها.",
  },
  {
    q: "هل يمكنني قراءة الكوميكس على هات كوميكس؟",
    a: "هات كوميكس لا يستضيف الكوميكس. القارئ الموجود في Studio يفتح ملفاتك أنت بصيغة CBZ وCBR داخل المتصفح، صفحة صفحة أو لوحة لوحة، بدون رفعها إلى أي مكان.",
  },
  {
    q: "كيف تعمل النقاط والرتب؟",
    a: "تكسب نقاطًا على ما تضيفه: نقطتان للمراجعة، و5 لرأي سريع عن كوميك، و5 للمقال، و10 لخارطة القراءة. النقاط ترفع رتبتك، وأنشط القرّاء يظهرون في لوحة المتصدرين.",
  },
];

/** FAQPage structured data for one language. */
export const faqJsonLd = (faqs: Faq[], lang: "en" | "ar") => ({
  "@type": "FAQPage",
  inLanguage: lang,
  mainEntity: faqs.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});
