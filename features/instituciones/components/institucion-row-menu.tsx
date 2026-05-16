"use client";

import { Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

import { RowActions, RowAction } from "@/components/ui/row-actions";
import { getInstitucionRowActions } from "@/features/instituciones/components/get-row-actions";
import type { InstitutionRow } from "../types";

interface InstitucionRowMenuProps {
  institucion: InstitutionRow;
}

export default function InstitucionRowMenu({
  institucion,
}: InstitucionRowMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actions = getInstitucionRowActions(institucion);

  if (actions.length === 0) return null;

  function navigateTo(hrefSuffix: string) {
    const params = new URLSearchParams(searchParams.toString());
    const [key, value] = hrefSuffix.replace(/^\?/, "").split("=");
    params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <RowActions ariaLabel={`Acciones para ${institucion.name}`}>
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
