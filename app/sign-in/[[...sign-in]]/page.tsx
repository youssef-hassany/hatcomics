import { SignIn } from "@clerk/nextjs";
import AuthScreen from "@/components/auth/AuthScreen";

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
