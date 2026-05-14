"use client";

import { Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { RowActions, RowAction } from "@/components/ui/row-actions";
import { getAnioRowActions } from "./get-row-actions";
import { ActorLike } from "@/lib/permissions";
import type { AnioConRelaciones } from "../types";

interface AnioRowMenuProps {
  currentUser: ActorLike;
  anio: AnioConRelaciones;
}

export default function AnioRowMenu({ currentUser, anio }: AnioRowMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actions = getAnioRowActions(currentUser, anio);
  if (actions.length === 0) return null;

  function navigateTo(href: string) {
    const params = new URLSearchParams(searchParams.toString());
    const [key, value] = href.replace(/^\?/, "").split("=");
    params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <RowActions ariaLabel={`Acciones para ${anio.name}`}>
      {actions.map((action) => {
        switch (action.key) {
          case "edit":
            return (
              <RowAction
                key={action.key}
                icon={Pencil}
                onClick={() => navigateTo(action.href)}
              >
                {action.label}
              </RowAction>
            );
          case "toggle":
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
          case "delete":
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
          default: {
            const _exhaustive: never = action;
            return null;
          }
        }
      })}
    </RowActions>
  );
}
