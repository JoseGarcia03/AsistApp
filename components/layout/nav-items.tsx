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
}

export default function NavItem({
  href,
  label,
  icon: Icon,
  onNavigate,
  exact = false,
}: NavItemProps) {
  const pathname = usePathname();

  const active = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`sidebar-item ${active ? "active" : ""}`}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
