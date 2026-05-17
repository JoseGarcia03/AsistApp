import { redirect } from "next/navigation";
import { headers } from "next/headers";
import SidebarShell from "@/components/layout/sidebar-shell";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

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

  const institution = session.user.institutionId
    ? await prisma.institution.findUnique({
        where: { id: session.user.institutionId },
        select: { name: true },
      })
    : null;

  return (
    <div className="flex h-screen overflow-hidden">
      <SidebarShell
        session={session}
        institutionName={institution?.name ?? null}
      />
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden bg-bg-default pt-12 lg:pt-0">
        {children}
      </main>
    </div>
  );
}
