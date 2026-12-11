import { SignIn } from "@clerk/nextjs";
import AuthScreen from "@/components/auth/AuthScreen";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Sign in",
    description: "Sign in to HatComics to see your readlist, your reviews and the latest from the people you follow.",
    path: "/sign-in",
  }),
  robots: { index: false, follow: true },
};

export default function SignInPage() {
  return (
    <AuthScreen
      title="Welcome back, reader!"
      caption="Your readlist, your reviews and the latest from the people you follow are right where you left them."
    >
      <SignIn />
    </AuthScreen>
  );
}
