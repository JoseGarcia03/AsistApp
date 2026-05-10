import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Sidebar from "@/components/layout/sidebar";
import { auth } from "@/lib/instance/auth-better";
import { Metadata } from "next";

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
      <div className="hidden lg:block">
        <Sidebar session={session} />
      </div>
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-bg-default">
        {children}
      </main>
    </div>
  );
}
