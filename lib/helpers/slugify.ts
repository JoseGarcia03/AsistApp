/**
 * Convierte una cadena en un slug compatible con URLs.
 *
 * Reglas:
 * - Minúsculas.
 * - Reemplaza espacios, guiones bajos y caracteres no alfanuméricos por guiones.
 * - Colapsa múltiples guiones consecutivos en uno solo.
 * - Recorta guiones al inicio y al final.
 *
 * Ejemplos:
 *   "Colegio San José" → "colegio-san-jose"
 *   "Institución 2000"  → "institucion-2000"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD") // descompone acentos (á → a + ◌́)
    .replace(/[\u0300-\u036f]/g, "") // elimina marcas diacríticas
    .replace(/[^\w\s-]/g, "") // quita caracteres no permitidos
    .replace(/[\s_]+/g, "-") // espacios y guiones bajos → guion
    .replace(/-+/g, "-") // colapsa múltiples guiones
    .replace(/^-|-$/g, "") // recorta guiones en bordes
    .slice(0, 100); // límite razonable
}
