// app/(dashboard)/reportes/layout.tsx
import PageHeader from "@/components/layout/page-header";

interface Props {
  children: React.ReactNode;
}

export const metadata = {
  title: "Reportes",
  description: "Visualiza y exporta reportes de asistencia, matrículas, asignaciones y auditoría.",
};

/**
 * Layout compartido para todas las rutas de reportes.
 *
 * Renderiza un PageHeader con el título "Reportes" y el contenido
 * de la sub-ruta debajo. Las sub-rutas individuales pueden agregar
 * sus propios títulos vía PageHeader en sus respectivas páginas.
 */
export default function ReportesLayout({ children }: Props) {
  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Reportes"
        description="Visualiza y exporta reportes del sistema"
      />
      <div className="flex-1 min-h-0 overflow-auto p-4 sm:p-6">
        {children}
      </div>
    </div>
  );
}
