"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";

export interface DialogParamControl {
  /** Está abierto el dialog. */
  isOpen: boolean;
  /** El valor del param si existe (para caso "editar=id"). null si es booleano (?nuevo=true). */
  value: string | null;
  /** Abre el dialog. Si pasás un valor, queda como ?param=valor. Si no, ?param=true. */
  open: (value?: string) => void;
  /** Cierra el dialog (elimina el param de la URL). */
  close: () => void;
  /** Setter compatible con la prop onOpenChange de Radix. */
  setOpen: (open: boolean) => void;
}

/**
 * Conecta el estado de un dialog a un parámetro de URL.
 *
 * @example
 * const nuevoDialog = useDialogParam("nuevo");
 * <FormDialog open={nuevoDialog.isOpen} onOpenChange={nuevoDialog.setOpen} />
 *
 * @example
 * const editarDialog = useDialogParam("editar");
 * editarDialog.open("abc123"); // navega a ?editar=abc123
 * console.log(editarDialog.value); // "abc123"
 */
export function useDialogParam(paramName: string): DialogParamControl {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const value = searchParams.get(paramName);
  const isOpen = value !== null && value !== "";

  const buildUrl = useCallback(
    (newValue: string | null) => {
      const params = new URLSearchParams(searchParams.toString());

      if (newValue === null) {
        params.delete(paramName);
      } else {
        params.set(paramName, newValue);
      }

      const queryString = params.toString();
      return `${pathname}${queryString ? `?${queryString}` : ""}`;
    },
    [searchParams, pathname, paramName],
  );

  const open = useCallback(
    (newValue: string = "true") => {
      router.push(buildUrl(newValue));
    },
    [router, buildUrl],
  );

  const close = useCallback(() => {
    router.push(buildUrl(null));
  }, [router, buildUrl]);

  const setOpen = useCallback(
    (shouldBeOpen: boolean) => {
      if (shouldBeOpen) {
        open();
      } else {
        close();
      }
    },
    [open, close],
  );

  return {
    isOpen,
    value: isOpen ? value : null,
    open,
    close,
    setOpen,
  };
}
