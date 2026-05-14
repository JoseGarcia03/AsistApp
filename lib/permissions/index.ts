import { Role } from "@prisma/client";

export type ActorLike = {
  id: string;
  role: Role;
  institutionId: string | null;
};

export type TargetLike = {
  id: string;
  role: Role;
  institutionId: string | null;
  name: string;
  active: boolean;
};

/**
 * Mapa central de todos los permisos del sistema.
 * Cada permiso define qué roles pueden ejercerlo.
 *
 * Convención: "recurso.accion" en minúsculas.
 * Acciones comunes: view, create, edit, delete, manage (todo lo anterior).
 */
export const PERMISSIONS = {
  // ───── Vistas (sidebar + páginas) ─────
  "dashboard.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"],

  "grupos.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "grupos.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "grupos.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "grupos.delete": ["SUPER_ADMIN", "ADMIN"],

  "materias.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "materias.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "materias.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "materias.delete": ["SUPER_ADMIN", "ADMIN"],

  "anios.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "anios.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "anios.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "anios.delete": ["SUPER_ADMIN", "ADMIN"],

  "asignaciones.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "asignaciones.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "asignaciones.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "asignaciones.delete": ["SUPER_ADMIN", "ADMIN"],

  "alumnos.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "alumnos.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "alumnos.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "alumnos.delete": ["SUPER_ADMIN", "ADMIN"],

  "matriculas.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "matriculas.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "matriculas.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],
  "matriculas.withdraw": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],

  "asistencia.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"],
  "asistencia.register": ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"],
  "asistencia.edit": ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"],
  "asistencia.edit_past": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"], // profesor solo edita el día actual
  "asistencia.justify": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"], // marcar como justificado coordinación

  "reportes.view": ["SUPER_ADMIN", "ADMIN", "COORDINADOR", "PROFESOR"],
  "reportes.export": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"],

  "usuarios.view": ["SUPER_ADMIN", "ADMIN"],
  "usuarios.create": ["SUPER_ADMIN", "ADMIN"],
  "usuarios.create_admin": ["SUPER_ADMIN"],
  "usuarios.create_coordinador": ["SUPER_ADMIN", "ADMIN"],
  "usuarios.create_profesor": ["SUPER_ADMIN", "ADMIN"],
  "usuarios.edit": ["SUPER_ADMIN", "ADMIN"],
  "usuarios.delete": ["SUPER_ADMIN"],
  "usuarios.change_role": ["SUPER_ADMIN", "ADMIN"],

  "configuracion.view": ["SUPER_ADMIN", "ADMIN"],
  "configuracion.edit": ["SUPER_ADMIN", "ADMIN"],

  "instituciones.view": ["SUPER_ADMIN"],
  "instituciones.manage": ["SUPER_ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

/**
 * Tipo derivado: cualquier key del objeto PERMISSIONS.
 * Te da autocompletado en TypeScript al usar can("...").
 */
export type Permission = keyof typeof PERMISSIONS;

/**
 * Verifica si un rol tiene un permiso específico.
 * Punto único para extender (jerarquía, scopes por institución, etc.).
 */
export function can(
  role: Role | undefined | null,
  permission: Permission,
): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

/**
 * Verifica si tiene AL MENOS UNO de varios permisos.
 * Útil cuando un botón se muestra si puede crear O editar, por ejemplo.
 */
export function canAny(
  role: Role | undefined | null,
  permissions: readonly Permission[],
): boolean {
  if (!role) return false;
  return permissions.some((p) => can(role, p));
}

/**
 * Verifica si tiene TODOS los permisos.
 * Útil para acciones complejas que requieren múltiples permisos.
 */
export function canAll(
  role: Role | undefined | null,
  permissions: readonly Permission[],
): boolean {
  if (!role) return false;
  return permissions.every((p) => can(role, p));
}

/**
 * ¿Puede `actor` editar a `target` desde la vista de gestión de usuarios?
 *
 * NO cubre auto-edición: eso vive en /perfil.
 */
export function canEditUser(actor: ActorLike, target: TargetLike): boolean {
  // Nadie se edita a sí mismo desde esta vista
  if (actor.id === target.id) return false;

  // SUPER_ADMIN puede editar a cualquiera (excepto a sí mismo, ya manejado arriba)
  if (actor.role === "SUPER_ADMIN") return true;

  // De aquí en adelante, requiere misma institución
  if (!actor.institutionId || actor.institutionId !== target.institutionId) {
    return false;
  }

  switch (actor.role) {
    case "ADMIN":
      // ADMIN edita a todos en su institución (incluye otros ADMIN)
      // Nota: no puede editar SUPER_ADMIN porque SUPER_ADMIN tiene institutionId = null
      // y ya cortamos arriba con el check de institución
      return true;

    case "COORDINADOR":
      // COORDINADOR edita solo PROFESOR y ESTUDIANTE de su institución
      return target.role === "PROFESOR" || target.role === "ESTUDIANTE";

    case "PROFESOR":
    case "ESTUDIANTE":
      // No editan a nadie desde esta vista
      return false;

    default:
      // Exhaustiveness check: si agregas un rol nuevo al enum,
      // TypeScript te obliga a manejarlo aquí
      const _exhaustive: never = actor.role;
      return false;
  }
}
