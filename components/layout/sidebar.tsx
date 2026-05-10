"use client";

import {
  bottomItems,
  filterNavByRole,
  navItems,
} from "@/lib/constants/navigation";
import { auth } from "@/lib/instance/auth-better";
import { Role } from "@prisma/client";
import NavItem from "./nav-items";
import { UserSection } from "./user-section";

type Session = typeof auth.$Infer.Session;

interface SidebarProps {
  session: Session;
  onNavigate?: () => void;
}

export default function Sidebar({ session, onNavigate }: SidebarProps) {
  const role = session.user.role as Role;

  const visibleNav = filterNavByRole(navItems, role);
  const visibleBottom = filterNavByRole(bottomItems, role);

  return (
    <aside className="notion-sidebar" aria-label="Navegación principal">
      <nav className="notion-sidebar-nav" aria-label="Secciones">
        {visibleNav.map((item) => (
          <NavItem
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <nav
        className="notion-sidebar-bottom"
        aria-label="Configuración y cuenta"
      >
        {visibleBottom.map((item) => (
          <NavItem
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <UserSection session={session} />
    </aside>
  );
}
