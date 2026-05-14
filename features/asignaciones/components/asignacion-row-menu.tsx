"use client";

import { Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { RowActions, RowAction } from "@/components/ui/row-actions";
import { getAsignacionRowActions } from "./get-row-actions";
import { ActorLike } from "@/lib/permissions";
import type { AsignacionConRelaciones } from "../types";

interface Props {
  currentUser: ActorLike;
  asignacion: AsignacionConRelaciones;
}

export default function AsignacionRowMenu({ currentUser, asignacion }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actions = getAsignacionRowActions(currentUser, asignacion);
  if (actions.length === 0) return null;

  function navigateTo(href: string) {
    const params = new URLSearchParams(searchParams.toString());
    const [key, value] = href.replace(/^\?/, "").split("=");
    params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <RowActions ariaLabel="Acciones de asignación">
      {actions.map((action) => {
        if (action.key === "edit") {
          return (
            <RowAction key={action.key} icon={Pencil} onClick={() => navigateTo(action.href)}>
              {action.label}
            </RowAction>
          );
        }

        if (action.key === "toggle") {
          return (
            <RowAction
              key={action.key}
              icon={action.active ? PowerOff : Power}
              onClick={() => navigateTo(action.href)}
              variant={action.active ? "danger" : "default"}
            >
              {action.label}
            </RowAction>
          );
        }

        return (
          <RowAction
            key={action.key}
            icon={Trash2}
            onClick={() => navigateTo(action.href)}
            variant="danger"
          >
            {action.label}
          </RowAction>
        );
      })}
    </RowActions>
  );
}
