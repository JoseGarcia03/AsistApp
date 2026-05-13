import { type ActorLike, can } from "@/lib/permissions";

type MateriaTarget = {
  id: string;
  name: string;
  active: boolean;
};

export type MateriaRowAction =
  | { key: "edit"; label: string; href: string }
  | { key: "toggle"; label: string; href: string; active: boolean }
  | { key: "delete"; label: string; href: string };

export function getMateriaRowActions(
  actor: ActorLike,
  materia: MateriaTarget,
): MateriaRowAction[] {
  const actions: MateriaRowAction[] = [];

  if (can(actor.role, "materias.edit")) {
    actions.push({
      key: "edit",
      label: "Editar",
      href: `?editar=${materia.id}`,
    });
    actions.push({
      key: "toggle",
      label: materia.active ? "Desactivar" : "Activar",
      href: `?toggle=${materia.id}`,
      active: materia.active,
    });
  }

  if (can(actor.role, "materias.delete")) {
    actions.push({
      key: "delete",
      label: "Eliminar",
      href: `?eliminar=${materia.id}`,
    });
  }

  return actions;
}
