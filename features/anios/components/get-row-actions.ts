import { type ActorLike, can } from "@/lib/permissions";

type AnioTarget = {
  id: string;
  name: string;
  active: boolean;
};

export type AnioRowAction =
  | { key: "edit"; label: string; href: string }
  | { key: "toggle"; label: string; href: string; active: boolean }
  | { key: "delete"; label: string; href: string };

export function getAnioRowActions(
  actor: ActorLike,
  anio: AnioTarget,
): AnioRowAction[] {
  const actions: AnioRowAction[] = [];

  if (can(actor.role, "anios.edit")) {
    actions.push({
      key: "edit",
      label: "Editar",
      href: `?editar=${anio.id}`,
    });
    actions.push({
      key: "toggle",
      label: anio.active ? "Desactivar" : "Activar",
      href: `?toggle=${anio.id}`,
      active: anio.active,
    });
  }

  if (can(actor.role, "anios.delete")) {
    actions.push({
      key: "delete",
      label: "Eliminar",
      href: `?eliminar=${anio.id}`,
    });
  }

  return actions;
}
