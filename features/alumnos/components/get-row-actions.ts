import { canEditUser, can, type ActorLike } from "@/lib/permissions";
import type { AlumnoConRelaciones } from "../types";

export type RowAction =
  | { key: "edit"; label: "Editar"; href: string }
  | { key: "toggle"; label: "Desactivar" | "Reactivar"; href: string; active: boolean }
  | { key: "delete"; label: "Eliminar"; href: string };

export function getAlumnoRowActions(
  actor: ActorLike,
  alumno: AlumnoConRelaciones,
): RowAction[] {
  const actions: RowAction[] = [];

  if (canEditUser(actor, alumno)) {
    actions.push({ key: "edit", label: "Editar", href: `?editar=${alumno.id}` });
    actions.push({
      key: "toggle",
      label: alumno.active ? "Desactivar" : "Reactivar",
      href: `?toggle=${alumno.id}`,
      active: alumno.active,
    });
  }

  if (can(actor.role, "alumnos.delete")) {
    actions.push({ key: "delete", label: "Eliminar", href: `?eliminar=${alumno.id}` });
  }

  return actions;
}
