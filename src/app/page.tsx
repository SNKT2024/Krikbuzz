import { AuthShell } from "@/client/components/AuthShell";
import { DashboardView } from "@/client/components/DashboardView";

export default function HomePage() {
  return (
    <AuthShell
      title="krikbuzz"
      subtitle="Sign in or create an account to continue."
      activeRoute="home"
    >
      <DashboardView />
    </AuthShell>
  );
}
