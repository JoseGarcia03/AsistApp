import { type ActorLike, can } from "@/lib/permissions";

type GrupoTarget = {
  id: string;
  name: string;
  active: boolean;
};

export type GrupoRowAction =
  | { key: "edit"; label: string; href: string }
  | { key: "toggle"; label: string; href: string; active: boolean }
  | { key: "delete"; label: string; href: string };

export function getGrupoRowActions(
  actor: ActorLike,
  grupo: GrupoTarget,
): GrupoRowAction[] {
  const actions: GrupoRowAction[] = [];

  if (can(actor.role, "grupos.edit")) {
    actions.push({
      key: "edit",
      label: "Editar",
      href: `?editar=${grupo.id}`,
    });
    actions.push({
      key: "toggle",
      label: grupo.active ? "Desactivar" : "Activar",
      href: `?toggle=${grupo.id}`,
      active: grupo.active,
    });
  }

  if (can(actor.role, "grupos.delete")) {
    actions.push({
      key: "delete",
      label: "Eliminar",
      href: `?eliminar=${grupo.id}`,
    });
  }

  return actions;
}
