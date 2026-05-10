// app/(dashboard)/usuarios/_components/usuario-row-menu.tsx
"use client";

import { Pencil } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";

import { RowActions, RowAction } from "@/components/ui/row-actions";
import { getUsuarioRowActions } from "@/lib/helper/get-row-actions";
import { ActorLike, TargetLike } from "@/lib/constants/permissions";

interface UsuarioRowMenuProps {
  currentUser: ActorLike;
  usuario: TargetLike;
}

export default function UsuarioRowMenu({
  currentUser,
  usuario,
}: UsuarioRowMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actions = getUsuarioRowActions(currentUser, usuario);

  if (actions.length === 0) return null;

  function navigateTo(hrefSuffix: string) {
    const params = new URLSearchParams(searchParams.toString());
    const [key, value] = hrefSuffix.replace(/^\?/, "").split("=");
    params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <RowActions ariaLabel={`Acciones para ${usuario.name}`}>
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
          default: {
            const _exhaustive: never = action.key;
            return null;
          }
        }
      })}
    </RowActions>
  );
}
