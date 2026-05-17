// features/reportes/components/report-loading-overlay.tsx
"use client";

import { Loader2 } from "lucide-react";

interface ReportLoadingOverlayProps {
  loading: boolean;
  children: React.ReactNode;
}

/**
 * Envuelve contenido (tabla, empty state) con un overlay semitransparente
 * y un spinner que se muestra cuando `loading` es true.
 * Útil para dar feedback visual cuando se recargan datos con filtros sin
 * reemplazar completamente el contenido existente.
 */
export function ReportLoadingOverlay({
  loading,
  children,
}: ReportLoadingOverlayProps) {
  return (
    <div className="relative">
      {children}
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 rounded-lg">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <Loader2 className="h-4 w-4 animate-spin" />
            Cargando datos...
          </div>
        </div>
      )}
    </div>
  );
}
