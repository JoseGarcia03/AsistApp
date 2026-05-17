// features/dashboard/types.ts
// Tipos compartidos para el dashboard principal.

import type { KpiItem } from "@/features/reportes/types";

/**
 * Resultado de la server action del dashboard.
 * No recibe input del cliente, por lo que no necesita Zod.
 *
 * - success: true → data contiene los KPI items renderizados.
 * - success: false → error contiene el mensaje para el usuario.
 */
export type DashboardKpisResult =
  | { success: true; data: KpiItem[] }
  | { success: false; error: string };

/**
 * Definición de un shortcut del dashboard.
 * Cada shortcut es una card clickeable que navega a una ruta.
 */
export interface ShortcutItem {
  href: string;
  title: string;
  description: string;
  icon: string; // lucide-react icon name
  permission: string; // "recurso.accion" para can()
}
