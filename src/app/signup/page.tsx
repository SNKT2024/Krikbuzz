import { AuthShell } from "@/client/components/AuthShell";
import { SignupForm } from "@/client/components/SignupForm";

export default function SignupPage() {
  return (
    <AuthShell title="Create your account" activeRoute="signup">
      <SignupForm />
    </AuthShell>
  );
}
