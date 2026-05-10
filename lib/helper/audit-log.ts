import { prisma } from "@/lib/client/prisma";
import { Prisma, type AuditAction } from "@prisma/client";

/**
 * Campos que NUNCA se loggean, sin importar el modelo.
 * Si tu schema agrega más campos sensibles (tokens, secretos), suma aquí.
 */
const SENSITIVE_FIELDS = new Set([
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "idToken",
  "secret",
]);

type Snapshot = Record<string, unknown>;

interface AuditLogParams {
  /** Usuario que dispara la acción (de la sesión) */
  userId: string;

  /**
   * Institución sobre la que aplica la acción.
   * `null` para acciones de SUPER_ADMIN sobre recursos sin institución
   * (ej. crear otra institución, crear otro SUPER_ADMIN).
   */
  institutionId: string | null;

  /** Tipo de acción */
  action: AuditAction;

  /** Nombre del modelo afectado: "User", "Group", "Subject", etc. */
  model: string;

  /** ID del registro afectado */
  recordId: string;

  /** Estado anterior. Solo se usa para UPDATE y DELETE. */
  before?: Snapshot | null;

  /** Estado nuevo. Solo se usa para CREATE y UPDATE. */
  after?: Snapshot | null;
}

/**
 * Registra una acción en el audit log.
 *
 * - No lanza errores: si falla, registra en consola y sigue.
 *   El audit log es secundario y NO debe bloquear la operación de negocio.
 * - Sanitiza campos sensibles (passwords, tokens) antes de guardar.
 * - Para UPDATE: guarda solo los campos que cambiaron entre before y after.
 */
export async function auditLog(params: AuditLogParams): Promise<void> {
  try {
    const changes = buildChangesPayload(params);

    if (changes === null) return;

    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        institutionId: params.institutionId,
        action: params.action,
        model: params.model,
        recordId: params.recordId,
        changes: changes as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    console.error("[auditLog] Falló el registro de auditoría:", error);
    // No re-throw: el log no debe romper la operación principal.
  }
}

// ────────────────────────────────────────────────────────────────────
// Helpers internos
// ────────────────────────────────────────────────────────────────────

function buildChangesPayload(params: AuditLogParams): Snapshot | null {
  const { action, before, after } = params;

  switch (action) {
    case "CREATE": {
      if (!after) return null;
      return { after: sanitize(after) };
    }
    case "DELETE": {
      if (!before) return null;
      return { before: sanitize(before) };
    }
    case "UPDATE": {
      if (!before || !after) return null;
      const diff = computeDiff(before, after);
      // Si nada cambió, no tiene sentido loggear "diff vacío"
      if (Object.keys(diff.before).length === 0) return null;
      return { before: sanitize(diff.before), after: sanitize(diff.after) };
    }
    default: {
      const _exhaustive: never = action;
      return null;
    }
  }
}

/**
 * Compara dos snapshots y devuelve solo los campos que cambiaron.
 * Comparación shallow (suficiente para casi todos los modelos).
 */
function computeDiff(
  before: Snapshot,
  after: Snapshot,
): { before: Snapshot; after: Snapshot } {
  const beforeDiff: Snapshot = {};
  const afterDiff: Snapshot = {};

  // Unión de keys de ambos lados
  const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

  for (const key of allKeys) {
    const b = before[key];
    const a = after[key];
    if (!shallowEqual(b, a)) {
      beforeDiff[key] = b;
      afterDiff[key] = a;
    }
  }

  return { before: beforeDiff, after: afterDiff };
}

function shallowEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  // Fechas: comparar por timestamp
  if (a instanceof Date && b instanceof Date)
    return a.getTime() === b.getTime();
  // null vs undefined los tratamos como iguales (no queremos diff por eso)
  if (a == null && b == null) return true;
  return false;
}

/**
 * Elimina campos sensibles del objeto.
 * Recursivo solo un nivel — no esperamos nesting profundo en snapshots de DB.
 */
function sanitize(obj: Snapshot): Snapshot {
  const clean: Snapshot = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_FIELDS.has(key)) continue;
    clean[key] = value;
  }
  return clean;
}
