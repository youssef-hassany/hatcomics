import React from "react";
import {
  ComicPanel,
  Starburst,
  display,
  halftone,
} from "@/components/ui/comic";

interface Props {
  /** Lucide icon element, e.g. <Shield />. */
  icon: React.ReactNode;
  title: string;
  description: React.ReactNode;
  /** One or two ComicButtons. */
  actions?: React.ReactNode;
  /** Short starburst shout, e.g. "Halt!" or "404!". Keep it to one or two words. */
  sticker?: React.ReactNode;
  stickerTone?: "yellow" | "orange" | "red";
  /** Show the "Need help?" support line. */
  showSupport?: boolean;
  /** Fill the viewport (route-level screens) or sit inside a page. */
  fullScreen?: boolean;
}

/**
 * Full-page message panel for access denied, banned, not found and error states.
 * A white panel on the halftone ink page, with an optional starburst sticker.
 */
const StatusScreen = ({
  icon,
  title,
  description,
  actions,
  sticker,
  stickerTone = "red",
  showSupport = true,
  fullScreen = true,
}: Props) => {
  return (
    <div
      className={`flex items-center justify-center bg-[#101014] px-6 py-20 ${
        fullScreen ? "min-h-screen" : ""
      }`}
      style={halftone("rgba(255,255,255,0.07)", 16)}
    >
      <div className="relative w-full max-w-lg">
        {sticker && (
          <Starburst
            tone={stickerTone}
            size={104}
            className="absolute -right-4 -top-12 z-10 sm:-right-10"
          >
            {sticker}
          </Starburst>
        )}

        <ComicPanel fill="white" shadow="orange" shadowSize="lg" padding="lg">
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-black text-yellow-300 [&>svg]:h-7 [&>svg]:w-7">
            {icon}
          </div>

          <h1 className={`${display.className} mb-3 text-5xl leading-none tracking-wide`}>
            {title}
          </h1>

          <div className="text-lg font-medium leading-snug text-zinc-800">
            {description}
          </div>

          {actions && (
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">{actions}</div>
          )}

          {showSupport && (
            <p className="mt-8 border-t-4 border-black pt-4 text-base text-zinc-700">
              Need help? Email{" "}
              <a
                href="mailto:hatcomicsorg@gmail.com"
                className="font-bold text-orange-700 underline decoration-2 underline-offset-2 hover:text-black"
              >
                hatcomicsorg@gmail.com
              </a>
            </p>
          )}
        </ComicPanel>
      </div>
    </div>
  );
};

export default StatusScreen;
