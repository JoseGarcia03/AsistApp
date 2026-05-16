import { Calendar, Users, ClipboardList } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";

interface AsistenciaEmptyStateProps {
  variant: "no-assignments" | "no-students" | "no-records";
  description?: string;
}

const VARIANT_CONFIG: Record<
  string,
  { icon: typeof Calendar; title: string; defaultDescription: string }
> = {
  "no-assignments": {
    icon: Calendar,
    title: "No hay asignaciones para hoy",
    defaultDescription:
      "No tienes clases asignadas para el día de hoy. Revisa tu horario o contacta a coordinación.",
  },
  "no-students": {
    icon: Users,
    title: "No hay alumnos en este grupo",
    defaultDescription:
      "Este grupo no tiene estudiantes matriculados activos.",
  },
  "no-records": {
    icon: ClipboardList,
    title: "No hay registros de asistencia para esta fecha",
    defaultDescription:
      "Aún no se ha registrado asistencia para esta fecha.",
  },
};

export default function AsistenciaEmptyState({
  variant,
  description,
}: AsistenciaEmptyStateProps) {
  const config = VARIANT_CONFIG[variant];

  if (!config) return null;

  return (
    <EmptyState
      icon={config.icon}
      title={config.title}
      description={description ?? config.defaultDescription}
    />
  );
}
