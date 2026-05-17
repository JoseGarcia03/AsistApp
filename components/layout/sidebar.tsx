"use client";

import {
  bottomItems,
  filterNavByRole,
  navItems,
} from "@/lib/constants/navigation";
import { auth } from "@/lib/auth/server";
import { Role } from "@prisma/client";
import NavItem from "./nav-items";
import { UserSection } from "./user-section";

type Session = typeof auth.$Infer.Session;

interface SidebarProps {
  session: Session;
  institutionName?: string | null;
  onNavigate?: () => void;
}

export default function Sidebar({
  session,
  institutionName,
  onNavigate,
}: SidebarProps) {
  const role = session.user.role as Role;

  const visibleNav = filterNavByRole(navItems, role);
  const visibleBottom = filterNavByRole(bottomItems, role);

  return (
    <aside className="notion-sidebar" aria-label="Navegación principal">
      {institutionName && (
        <div
          className="px-4 py-3 border-b border-[var(--color-border-subtle)]"
          title={institutionName}
        >
          <p className="text-sm font-semibold text-[#37352F] truncate">
            {institutionName}
          </p>
        </div>
      )}

      <nav className="notion-sidebar-nav" aria-label="Secciones">
        {visibleNav.map((item) => (
          <NavItem
            key={item.href}
            href={item.href}
            label={item.label}
            icon={item.icon}
            onNavigate={onNavigate}
            disabled={item.disabled}
            disabledReason={item.disabledReason}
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
            disabled={item.disabled}
            disabledReason={item.disabledReason}
          />
        ))}
      </nav>

      <UserSection session={session} />
    </aside>
  );
}
