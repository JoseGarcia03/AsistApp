"use client";

import { ArrowRightLeft, UserMinus } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RowAction, RowActions } from "@/components/ui/row-actions";
import { type ActorLike } from "@/lib/permissions";
import type { MatriculaConRelaciones } from "@/features/matriculas/types";
import { getMatriculaRowActions } from "./get-row-actions";

interface MatriculaRowMenuProps {
  currentUser: ActorLike;
  matricula: MatriculaConRelaciones;
}

export default function MatriculaRowMenu({ currentUser, matricula }: MatriculaRowMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const actions = getMatriculaRowActions(currentUser, matricula);
  if (actions.length === 0) return null;

  function navigateTo(href: string) {
    const params = new URLSearchParams(searchParams.toString());
    const [key, value] = href.replace(/^\?/, "").split("=");
    params.set(key, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <RowActions ariaLabel={`Acciones para ${matricula.student.name}`}>
      {actions.map((action) => {
        if (action.key === "transfer") {
          return (
            <RowAction
              key={action.key}
              icon={ArrowRightLeft}
              onClick={() => navigateTo(action.href)}
            >
              {action.label}
            </RowAction>
          );
        }

        return (
          <RowAction
            key={action.key}
            icon={UserMinus}
            variant="danger"
            onClick={() => navigateTo(action.href)}
          >
            {action.label}
          </RowAction>
        );
      })}
    </RowActions>
  );
}
