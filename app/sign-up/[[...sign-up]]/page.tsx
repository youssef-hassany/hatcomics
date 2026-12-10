import { SignUp } from "@clerk/nextjs";
import AuthScreen from "@/components/auth/AuthScreen";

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
