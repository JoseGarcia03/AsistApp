import { Role } from "@prisma/client";

interface RoleBadgeProps {
  role: Role;
}

const ROLE_CONFIG: Record<Role, { label: string; className: string }> = {
  SUPER_ADMIN: { label: "Super Admin", className: "badge-role-super" },
  ADMIN: { label: "Admin", className: "badge-role-admin" },
  COORDINADOR: { label: "Coordinador", className: "badge-role-coord" },
  PROFESOR: { label: "Profesor", className: "badge-role-teacher" },
  ESTUDIANTE: { label: "Estudiante", className: "badge-role-student" },
};

export default function RoleBadge({ role }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  return <span className={`badge ${config.className}`}>{config.label}</span>;
}
