"use client";

import Link from "next/link";
import {
  ClipboardCheck,
  BarChart3,
  Users,
  Layers,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@prisma/client";
import { can } from "@/lib/permissions";
import type { Permission } from "@/lib/permissions";

// ─── Shortcut Definition ────────────────────────────────────────

interface ShortcutDef {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  permission: Permission; // "recurso.accion" para can()
}

const availableShortcuts: ShortcutDef[] = [
  {
    href: "/asistencia",
    title: "Marcar asistencia",
    description:
      "Registra la asistencia diaria de tus grupos de forma rápida.",
    icon: ClipboardCheck,
    permission: "asistencia.view",
  },
  {
    href: "/reportes",
    title: "Ver reportes",
    description:
      "Accede a reportes detallados de asistencia, matrículas y más.",
    icon: BarChart3,
    permission: "reportes.view",
  },
  {
    href: "/alumnos",
    title: "Gestionar alumnos",
    description:
      "Administra los estudiantes de la institución.",
    icon: Users,
    permission: "alumnos.view",
  },
  {
    href: "/grupos",
    title: "Gestionar grupos",
    description:
      "Administra los grupos y cursos de la institución.",
    icon: Layers,
    permission: "grupos.view",
  },
];

// ─── Component ──────────────────────────────────────────────────

interface DashboardShortcutsProps {
  role: Role;
}

/**
 * Grilla de tarjetas de acceso rápido del dashboard.
 *
 * Cada tarjeta es un Link que navega a una sección del sistema.
 * La visibilidad se controla por permisos vía `can(role, permission)`.
 *
 * Diseño Notion-style:
 * - Bordes sutiles, sombras ligeras
 * - Icono + título + descripción
 * - Hover con cambio sutil de fondo
 * - Focus rings para accesibilidad
 * - Touch targets mínimos de 44×44px
 */
export default function DashboardShortcuts({ role }: DashboardShortcutsProps) {
  const visibleShortcuts = availableShortcuts.filter((shortcut) =>
    can(role, shortcut.permission),
  );

  if (visibleShortcuts.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        No hay accesos rápidos disponibles para tu rol.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {visibleShortcuts.map((shortcut) => {
        const Icon = shortcut.icon;
        return (
          <Link
            key={shortcut.href}
            href={shortcut.href}
            className="group flex min-h-[44px] items-start gap-4 rounded-lg border border-border-default bg-bg-default p-5 shadow-sm transition-colors hover:border-border-hover hover:bg-bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring-default focus-visible:ring-offset-2"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bg-subtle text-text-secondary group-hover:text-text-default"
              aria-hidden="true"
            >
              <Icon size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-text-default">
                {shortcut.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                {shortcut.description}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
