import { redirect } from "next/navigation";
import { headers } from "next/headers";
import SidebarShell from "@/components/layout/sidebar-shell";
import { auth } from "@/lib/auth/server";

interface Props {
  children: React.ReactNode;
}

export default async function DashboardLayout({ children }: Props) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <SidebarShell session={session} />
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-bg-default pt-12 lg:pt-0">
        {children}
      </main>
    </div>
  );
}
