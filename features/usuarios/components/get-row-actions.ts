import {
  canEditUser,
  type ActorLike,
  type TargetLike,
} from "@/lib/permissions";

export type RowAction =
  | { key: "edit"; label: "Editar"; href: string }
  | {
      key: "toggle";
      label: "Desactivar" | "Reactivar";
      href: string;
      active: boolean;
    };

export function getUsuarioRowActions(
  actor: ActorLike,
  target: TargetLike,
): RowAction[] {
  const actions: RowAction[] = [];

  if (canEditUser(actor, target)) {
    actions.push({
      key: "edit",
      label: "Editar",
      href: `?editar=${target.id}`,
    });
    actions.push({
      key: "toggle",
      label: target.active ? "Desactivar" : "Reactivar",
      href: `?toggle=${target.id}`,
      active: target.active,
    });
  }

  return actions;
}
