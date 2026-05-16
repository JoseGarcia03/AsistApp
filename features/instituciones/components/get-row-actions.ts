import type { InstitutionRow } from "../types";

export type RowAction =
  | { key: "edit"; label: "Editar"; href: string }
  | {
      key: "toggle";
      label: "Desactivar" | "Reactivar";
      href: string;
      active: boolean;
    }
  | { key: "delete"; label: "Eliminar"; href: string };

export function getInstitucionRowActions(
  institucion: InstitutionRow,
): RowAction[] {
  const actions: RowAction[] = [
    { key: "edit", label: "Editar", href: `?editar=${institucion.id}` },
    {
      key: "toggle",
      label: institucion.active ? "Desactivar" : "Reactivar",
      href: `?toggle=${institucion.id}`,
      active: institucion.active,
    },
    { key: "delete", label: "Eliminar", href: `?eliminar=${institucion.id}` },
  ];

  return actions;
}
