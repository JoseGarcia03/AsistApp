"use client";

import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";

interface NavItemProps {
  href: string;
  label: string;
  icon: LucideIcon;
  onNavigate?: () => void;
  /**
   * Si es true, solo activa cuando la ruta coincide exactamente.
   * Útil para rutas raíz como "/" que serían padre de todo.
   */
  exact?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export default function NavItem({
  href,
  label,
  icon: Icon,
  onNavigate,
  exact = false,
  disabled = false,
  disabledReason,
}: NavItemProps) {
  const pathname = usePathname();

  const active = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  const baseClasses = `sidebar-item ${active ? "active" : ""}`;

  if (disabled) {
    return (
      <span
        className={`${baseClasses} opacity-50 cursor-not-allowed pointer-events-none`}
        title={disabledReason ?? "No disponible"}
        aria-disabled="true"
      >
        <Icon size={16} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={baseClasses}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
