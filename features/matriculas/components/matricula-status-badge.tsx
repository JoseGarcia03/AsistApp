import { EnrollmentStatus } from "@prisma/client";

interface MatriculaStatusBadgeProps {
  status: EnrollmentStatus;
}

const STATUS_LABELS: Record<EnrollmentStatus, string> = {
  ACTIVE: "Activa",
  WITHDRAWN: "Retirada",
  TRANSFERRED: "Transferida",
  PROMOTED: "Promovida",
  REPEATED: "Repitencia",
  GRADUATED: "Graduada",
};

const STATUS_CLASSES: Record<EnrollmentStatus, string> = {
  ACTIVE: "badge-asistio",
  WITHDRAWN: "badge-no-asistio",
  TRANSFERRED: "badge-retardo",
  PROMOTED: "badge-justificado",
  REPEATED: "badge-no-autorizada",
  GRADUATED: "badge-active",
};

export default function MatriculaStatusBadge({ status }: MatriculaStatusBadgeProps) {
  return <span className={`badge ${STATUS_CLASSES[status]}`}>{STATUS_LABELS[status]}</span>;
}
