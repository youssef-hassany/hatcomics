import { SignUp } from "@clerk/nextjs";
import AuthScreen from "@/components/auth/AuthScreen";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Create a free account",
  description:
    "Join HatComics for free: rate and review comics, keep a readlist, post reading roadmaps and lists, and follow readers with your taste.",
  path: "/sign-up",
});

export default function SignUpPage() {
  return (
    <AuthScreen
      title="Grab your hat. Join the crew."
      caption="Make an account to rate what you read, write reviews, keep a readlist and follow fans with your taste."
      sticker="Free!"
    >
      <SignUp />
    </AuthScreen>
  );
}
