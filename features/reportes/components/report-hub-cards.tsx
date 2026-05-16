// features/reportes/components/report-hub-cards.tsx
"use client";

import Link from "next/link";
import {
  BarChart3,
  ClipboardCheck,
  GraduationCap,
  UserCheck,
  ShieldAlert,
  LucideIcon,
} from "lucide-react";
import type { Role } from "@prisma/client";
import { can } from "@/lib/permissions";

// ─── Card Definition ────────────────────────────────────────────

interface ReportCardDef {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** Rol mínimo requerido para ver esta card (además de `reportes.view`) */
  minRole: Role;
}

const availableReports: ReportCardDef[] = [
  {
    href: "/reportes",
    title: "Dashboard KPIs",
    description: "Métricas generales de la institución: matrículas, asistencia, asignaciones y suplencias.",
    icon: BarChart3,
    minRole: "PROFESOR",
  },
  {
    href: "/reportes/asistencia",
    title: "Asistencia",
    description: "Reporte detallado de asistencia por grupo, materia y rango de fechas.",
    icon: ClipboardCheck,
    minRole: "PROFESOR",
  },
  {
    href: "/reportes/matriculas",
    title: "Matrículas",
    description: "Estado de matrículas: activas, retiradas, transferidas y promovidas.",
    icon: UserCheck,
    minRole: "COORDINADOR",
  },
  {
    href: "/reportes/asignaciones",
    title: "Asignaciones",
    description: "Asignaciones activas, suplencias vigentes y docentes por grupo.",
    icon: GraduationCap,
    minRole: "COORDINADOR",
  },
  {
    href: "/reportes/auditoria",
    title: "Auditoría",
    description: "Registro de cambios realizados en el sistema (solo ADMIN y SUPER_ADMIN).",
    icon: ShieldAlert,
    minRole: "ADMIN",
  },
];

// ─── Component ──────────────────────────────────────────────────

interface ReportHubCardsProps {
  role: Role;
}

/**
 * Grilla de cards de reportes disponibles, filtradas por rol.
 *
 * Cada card es un Link que navega a la sub-ruta del reporte.
 * La visibilidad se controla por:
 * 1. `reportes.view` (permiso global, ya verificado en la page)
 * 2. `minRole` de cada card (filtro adicional por rol dentro del hub)
 */
export default function ReportHubCards({ role }: ReportHubCardsProps) {
  const visibleReports = availableReports.filter(
    (report) => can(role, "reportes.view") && roleSatisfiesMin(report.minRole, role),
  );

  if (visibleReports.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        No hay reportes disponibles para tu rol.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {visibleReports.map((report) => {
        const Icon = report.icon;
        return (
          <Link
            key={report.href}
            href={report.href}
            className="group rounded-lg border border-border-default bg-bg-default p-5 transition-colors hover:border-border-hover hover:bg-bg-muted"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-bg-subtle text-text-secondary group-hover:text-text-default">
              <Icon size={20} aria-hidden="true" />
            </div>
            <h3 className="text-sm font-semibold text-text-default">
              {report.title}
            </h3>
            <p className="mt-1 text-xs text-text-secondary leading-relaxed">
              {report.description}
            </p>
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Determina si el rol del usuario satisface el mínimo requerido.
 * Basado en jerarquía: SUPER_ADMIN > ADMIN > COORDINADOR > PROFESOR > ESTUDIANTE
 */
function roleSatisfiesMin(minRole: Role, userRole: Role): boolean {
  const hierarchy: Record<Role, number> = {
    SUPER_ADMIN: 5,
    ADMIN: 4,
    COORDINADOR: 3,
    PROFESOR: 2,
    ESTUDIANTE: 1,
  };

  return hierarchy[userRole] >= hierarchy[minRole];
}
