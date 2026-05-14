import { type ActorLike, can } from "@/lib/permissions";

type AsignacionTarget = {
  id: string;
  active: boolean;
};

export type AsignacionRowAction =
  | { key: "edit"; label: string; href: string }
  | { key: "toggle"; label: string; href: string; active: boolean }
  | { key: "delete"; label: string; href: string };

export function getAsignacionRowActions(
  actor: ActorLike,
  asignacion: AsignacionTarget,
): AsignacionRowAction[] {
  const actions: AsignacionRowAction[] = [];

  if (can(actor.role, "asignaciones.edit") && asignacion.active) {
    actions.push({ key: "edit", label: "Editar", href: `?editar=${asignacion.id}` });
  }

  if (can(actor.role, "asignaciones.edit")) {
    actions.push({
      key: "toggle",
      label: asignacion.active ? "Desactivar" : "Activar",
      href: `?toggle=${asignacion.id}`,
      active: asignacion.active,
    });
  }

  if (can(actor.role, "asignaciones.delete")) {
    actions.push({ key: "delete", label: "Eliminar", href: `?eliminar=${asignacion.id}` });
  }

  return actions;
}
