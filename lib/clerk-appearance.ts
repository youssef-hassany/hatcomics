import type { ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/nextjs";
import { body, display } from "@/components/ui/comic";

type Appearance = NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

/**
 * Dresses Clerk's sign-in / sign-up / user-button UI in the comic kit's look.
 * Clerk styles go into the `clerk` CSS layer (declared in globals.css), so the
 * Tailwind classes below win without `!important`.
 */
export const clerkAppearance: Appearance = {
  cssLayerName: "clerk",
  variables: {
    colorPrimary: "#ea580c",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#18181b",
    colorForeground: "#f4f4f5",
    colorMutedForeground: "#a1a1aa",
    colorInput: "#ffffff",
    colorInputForeground: "#000000",
    colorDanger: "#dc2626",
    colorNeutral: "#f4f4f5",
    borderRadius: "0",
    fontFamily: body.style.fontFamily,
  },
  elements: {
    card: "border-4 border-zinc-100 shadow-[9px_9px_0_0_#ea580c]",
    cardBox: "rounded-none shadow-none",
    headerTitle: `${display.className} text-4xl tracking-wide font-normal`,
    headerSubtitle: "text-base text-zinc-300",
    formFieldLabel: `${display.className} text-lg tracking-wide font-normal text-zinc-100`,
    formFieldInput:
      "border-[3px] border-black text-base font-medium shadow-[3px_3px_0_0_#ea580c] focus:shadow-[4px_4px_0_0_#facc15]",
    formButtonPrimary: `${display.className} border-4 border-black bg-orange-600 text-xl tracking-wide font-normal normal-case shadow-[4px_4px_0_0_#000] hover:bg-orange-600 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none transition-transform`,
    socialButtonsBlockButton:
      "border-[3px] border-zinc-100 bg-zinc-900 font-semibold shadow-[3px_3px_0_0_#ea580c] hover:bg-zinc-800",
    dividerLine: "bg-zinc-600",
    footer: "bg-zinc-900 bg-none",
    footerActionLink: "font-bold text-orange-500 hover:text-yellow-300",
    avatarBox: "border-2 border-zinc-100",
    userButtonPopoverCard: "border-4 border-zinc-100 shadow-[6px_6px_0_0_#ea580c]",
    userButtonPopoverActionButton: "font-semibold hover:bg-zinc-800",
  },
};
