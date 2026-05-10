import { Role } from "@prisma/client";

/**
 * Información mínima del usuario actual necesaria para aplicar scope.
 */
export interface UserScope {
  role: Role;
  institutionId: string | null;
}

/**
 * ¿Es el usuario un SUPER_ADMIN? (ve todo, sin restricción)
 */
export function isSuperAdmin(user: UserScope): boolean {
  return user.role === "SUPER_ADMIN";
}

/**
 * Devuelve el filtro WHERE de institución que debe aplicarse según el rol.
 *
 * - SUPER_ADMIN: sin restricción (puede filtrar opcionalmente).
 * - Otros roles: forzados a su institución.
 *
 * @param user - el usuario actual (de la sesión)
 * @param requestedInstitutionId - si SUPER_ADMIN filtró por institución específica
 * @returns objeto con el filtro a mergear en el WHERE
 */
export function institutionScope(
  user: UserScope,
  requestedInstitutionId?: string,
): { institutionId?: string } {
  // SUPER_ADMIN: respeta el filtro pedido o sin filtro
  if (isSuperAdmin(user)) {
    return requestedInstitutionId
      ? { institutionId: requestedInstitutionId }
      : {};
  }

  // Otros: forzado a su institución
  if (!user.institutionId) {
    // Edge case: usuario no-super-admin sin institución.
    // Esto no debería pasar en producción. Lo bloqueamos por seguridad.
    return { institutionId: "__no_match__" };
  }

  return { institutionId: user.institutionId };
}
