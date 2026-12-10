import React from "react";
import {
  CaptionBox,
  HalftoneSection,
  SectionHeading,
  Starburst,
} from "@/components/ui/comic";

interface Props {
  title: string;
  caption: string;
  /** Optional starburst on the form corner, e.g. "Free!". */
  sticker?: React.ReactNode;
  /** The Clerk <SignIn /> or <SignUp /> widget (styled via lib/clerk-appearance). */
  children: React.ReactNode;
}

/** Split splash page around the Clerk auth widget. */
const AuthScreen = ({ title, caption, sticker, children }: Props) => {
  return (
    <HalftoneSection
      variant="ink"
      width="6xl"
      rule={false}
      className="flex min-h-[calc(100vh-4rem)] items-center py-12 lg:py-16 [&>div]:w-full"
    >
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading as="h1" size="lg" tilt>
            {title}
          </SectionHeading>
          <CaptionBox className="mt-8 max-w-md">{caption}</CaptionBox>
        </div>

        <div className="relative mx-auto w-fit">
          {sticker && (
            <Starburst size={96} className="absolute -right-6 -top-10 z-10">
              {sticker}
            </Starburst>
          )}
          {children}
        </div>
      </div>
    </HalftoneSection>
  );
};

export default AuthScreen;
