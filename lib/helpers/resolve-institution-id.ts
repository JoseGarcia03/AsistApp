// lib/helper/resolve-institution-id.ts
import "server-only";

import type { ActorContext } from "../helpers/require-session";

/**
 * Resultado de una resolución exitosa o fallida.
 * Usamos shape Result en lugar de throw para integrar fácilmente con
 * server actions que devuelven { success: false, error }.
 */
export type ResolveResult =
  | { ok: true; institutionId: string | null }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

interface ResolveForCreateOptions {
  /** Actor que dispara la creación */
  actor: ActorContext;
  /** institutionId que vino del cliente (puede ser null/undefined) */
  requested: string | null | undefined;
  /**
   * Si es `true`, el recurso permite `institutionId: null` cuando lo crea
   * un SUPER_ADMIN (típicamente porque el recurso pertenece a la "raíz"
   * del sistema, ej: otro SUPER_ADMIN, o una nueva Institución).
   *
   * Si es `false`, SUPER_ADMIN siempre debe elegir una institución.
   */
  allowSuperAdminGlobal: boolean;
}

/**
 * Resuelve el institutionId final al CREAR un recurso.
 *
 * Reglas:
 * - SUPER_ADMIN puede elegir cualquier institución, o ninguna si
 *   `allowSuperAdminGlobal` es true (típico: crear otro SUPER_ADMIN).
 * - Otros roles: forzados a su propia institución (ignora lo que mandó
 *   el cliente). Si no tienen, error.
 */
export function resolveInstitutionIdForCreate(
  opts: ResolveForCreateOptions,
): ResolveResult {
  const { actor, requested, allowSuperAdminGlobal } = opts;

  if (actor.role === "SUPER_ADMIN") {
    // SUPER_ADMIN: puede elegir
    if (!requested) {
      if (allowSuperAdminGlobal) {
        return { ok: true, institutionId: null };
      }
      return {
        ok: false,
        error: "La institución es requerida",
        fieldErrors: { institutionId: ["Debe seleccionar una institución"] },
      };
    }
    return { ok: true, institutionId: requested };
  }

  // Resto de roles: forzados a su propia institución
  if (!actor.institutionId) {
    return {
      ok: false,
      error: "Tu cuenta no tiene institución asignada",
    };
  }

  return { ok: true, institutionId: actor.institutionId };
}

interface ResolveForUpdateOptions {
  /** Actor que dispara la edición */
  actor: ActorContext;
  /** institutionId que vino del cliente (puede ser null/undefined) */
  requested: string | null | undefined;
  /** institutionId actual del recurso en BD */
  current: string | null;
}

/**
 * Resuelve el institutionId final al EDITAR un recurso existente.
 *
 * Reglas:
 * - SUPER_ADMIN puede mover el recurso a otra institución (o a `null`).
 *   Si el cliente no mandó nada, mantiene la actual.
 * - Otros roles: SIEMPRE mantienen la institución actual del recurso,
 *   ignoran lo que vino del cliente (defensa contra ataques donde un
 *   ADMIN manipula el form para mover un recurso a otra institución).
 *
 * Esta función nunca falla — siempre puede devolver un valor.
 */
export function resolveInstitutionIdForUpdate(
  opts: ResolveForUpdateOptions,
): string | null {
  const { actor, requested, current } = opts;

  if (actor.role === "SUPER_ADMIN") {
    // Si el cliente mandó undefined explícitamente, mantenemos la actual
    return requested === undefined ? current : (requested ?? null);
  }

  // Otros roles: nunca mueven recursos entre instituciones desde edición
  return current;
}
