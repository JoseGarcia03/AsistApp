import { EnrollmentStatus } from "@prisma/client";
import { can, type ActorLike } from "@/lib/permissions";

type MatriculaTarget = {
  id: string;
  status: EnrollmentStatus;
};

export type MatriculaRowAction =
  | { key: "transfer"; label: "Transferir"; href: string }
  | { key: "withdraw"; label: "Retirar"; href: string };

export function getMatriculaRowActions(
  actor: ActorLike,
  matricula: MatriculaTarget,
): MatriculaRowAction[] {
  const actions: MatriculaRowAction[] = [];

  if (matricula.status === "ACTIVE" && can(actor.role, "matriculas.edit")) {
    actions.push({
      key: "transfer",
      label: "Transferir",
      href: `?transferir=${matricula.id}`,
    });
  }

  if (matricula.status === "ACTIVE" && can(actor.role, "matriculas.withdraw")) {
    actions.push({
      key: "withdraw",
      label: "Retirar",
      href: `?retirar=${matricula.id}`,
    });
  }

  return actions;
}
