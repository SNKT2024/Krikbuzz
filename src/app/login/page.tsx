import { Suspense } from "react";
import { AuthShell } from "@/client/components/AuthShell";
import { LoginForm } from "@/client/components/LoginForm";

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" activeRoute="login">
      <Suspense
        fallback={
          <div className="card p-6 text-center text-sm text-[var(--flat-muted)]">
            Loading...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
