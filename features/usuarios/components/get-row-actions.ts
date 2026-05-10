import type { Role } from "@prisma/client";
import { canEditUser } from "../../../lib/constants/permissions";

type ActorLike = {
  id: string;
  role: Role;
  institutionId: string | null;
};

type TargetLike = {
  id: string;
  role: Role;
  institutionId: string | null;
  name: string;
};

export type RowAction = { key: "edit"; label: "Editar"; href: string };
// Listo para crecer:
// | { key: "reset-password"; label: "Cambiar contraseña"; onSelect: () => void }
// | { key: "deactivate"; label: "Desactivar"; onSelect: () => void; destructive: true }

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
  }

  return actions;
}
