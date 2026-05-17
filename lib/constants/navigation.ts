import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  BarChart2,
  Users,
  Settings,
  Users2,
  Link2,
  GraduationCap,
  UserCheck,
  LucideIcon,
  Building2,
  CalendarRange,
} from "lucide-react";
import { Role } from "@prisma/client";
import { can, type Permission } from "../permissions";

export interface NavLink {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Permiso requerido para que el item aparezca en el sidebar */
  permission: Permission;
  /** Si es true, el item se muestra deshabilitado (no navegable) */
  disabled?: boolean;
  /** Tooltip / razon del por que esta deshabilitado */
  disabledReason?: string;
}

export const navItems: readonly NavLink[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    permission: "dashboard.view",
  },
  {
    label: "Grupos",
    href: "/grupos",
    icon: Users2,
    permission: "grupos.view",
  },
  {
    label: "Materias",
    href: "/materias",
    icon: BookOpen,
    permission: "materias.view",
  },
  {
    label: "Años escolares",
    href: "/anos-escolares",
    icon: CalendarRange,
    permission: "anios.view",
  },
  {
    label: "Asignaciones",
    href: "/asignaciones",
    icon: Link2,
    permission: "asignaciones.view",
  },
  {
    label: "Alumnos",
    href: "/alumnos",
    icon: GraduationCap,
    permission: "alumnos.view",
  },
  {
    label: "Matrículas",
    href: "/matriculas",
    icon: UserCheck,
    permission: "matriculas.view",
  },
  {
    label: "Asistencia",
    href: "/asistencia",
    icon: ClipboardList,
    permission: "asistencia.view",
  },
  {
    label: "Reportes",
    href: "/reportes",
    icon: BarChart2,
    permission: "reportes.view",
  },
] as const;

export const bottomItems: readonly NavLink[] = [
  {
    label: "Instituciones",
    href: "/instituciones",
    icon: Building2,
    permission: "instituciones.view",
  },
  {
    label: "Usuarios",
    href: "/usuarios",
    icon: Users,
    permission: "usuarios.view",
  },
  {
    label: "Configuración",
    href: "/configuracion",
    icon: Settings,
    permission: "configuracion.view",
    disabled: true,
    disabledReason: "Próximamente",
  },
] as const;

/**
 * Filtra los items que el rol puede ver.
 */
export function filterNavByRole(
  items: readonly NavLink[],
  role: Role | undefined | null,
): readonly NavLink[] {
  if (!role) return [];
  return items.filter((item) => can(role, item.permission));
}
