import { randomInt } from "crypto";

/**
 * Genera una contraseña temporal legible y segura.
 *
 * Formato: "Asistapp-XXXX" donde XXXX son 4 caracteres alfanuméricos
 * sin caracteres ambiguos (0, O, 1, l, I).
 *
 * Ejemplo: "Asistapp-7K2m"
 */
export function generateTemporaryPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const length = 4;

  let suffix = "";
  for (let i = 0; i < length; i++) {
    suffix += chars[randomInt(0, chars.length)];
  }

  return `Asistapp-${suffix}`;
}
