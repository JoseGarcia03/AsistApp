import { auth } from "@/lib/instance/auth-better";
import LogoutButton from "../ui/logout-button";

type Session = typeof auth.$Infer.Session;

interface Props {
  session: Session;
}

export function UserSection({ session }: Props) {
  return (
    <div className="sidebar-footer">
      <div className="sidebar-user">
        <p
          className="sidebar-user-name"
          title={session?.user?.name ?? undefined}
        >
          {session?.user?.name} {session?.user?.lastname}
        </p>
        <p
          className="sidebar-user-email"
          title={session?.user?.email ?? undefined}
        >
          {session?.user?.email}
        </p>
      </div>
      <LogoutButton />
    </div>
  );
}
