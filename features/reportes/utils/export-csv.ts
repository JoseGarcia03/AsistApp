// features/reportes/utils/export-csv.ts
// Utilidad genérica para exportar datos a CSV con UTF-8 BOM.

import type { CsvColumn } from "../types";

/**
 * Exporta datos a un archivo CSV con encoding UTF-8 (BOM incluido).
 *
 * - Escapa correctamente campos con comas, saltos de línea y comillas dobles.
 * - Omite filas vacías (todos los campos vacíos).
 * - No hace nada si `rows` está vacío.
 *
 * @param rows - Array de objetos a exportar
 * @param columns - Definición de columnas con formateo opcional
 * @param filename - Nombre del archivo (ej: "reporte-asistencia.csv")
 */
export function exportToCsv<T>(
  rows: T[],
  columns: CsvColumn<T>[],
  filename: string,
): void {
  if (rows.length === 0 || columns.length === 0) return;

  // BOM para que Excel reconozca UTF-8
  const BOM = "\uFEFF";

  // Header row
  const headers = columns.map((c) => escapeCsvField(c.label)).join(",");

  // Data rows (filtrar vacías)
  const dataRows = rows
    .map((row) =>
      columns
        .map((col) => {
          const value = row[col.key];
          const formatted = col.format
            ? col.format(value)
            : String(value ?? "");
          return escapeCsvField(formatted);
        })
        .join(","),
    )
    .filter((line) => line.replace(/,/g, "").length > 0);

  if (dataRows.length === 0) return;

  const csv = BOM + headers + "\n" + dataRows.join("\n");

  // Disparar descarga desde el cliente
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Escapa un campo CSV:
 * - Si contiene coma, comillas dobles o salto de línea, se envuelve en comillas dobles.
 * - Las comillas dobles internas se duplican.
 */
function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
