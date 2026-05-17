// features/reportes/utils/use-scroll-to-table.ts
"use client";

import { useEffect, useRef } from "react";

/**
 * Hook que hace scroll al elemento con el id dado cuando cambia la página.
 * Usado en reportes para evitar que el scroll salte arriba al cambiar de página.
 */
export function useScrollToTableOnPageChange(page: number, tableId = "report-table") {
  const previousPage = useRef(page);

  useEffect(() => {
    if (page !== previousPage.current) {
      previousPage.current = page;
      const el = document.getElementById(tableId);
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollTop = window.scrollY + rect.top - 80; // 80px de margen
        window.scrollTo({ top: scrollTop, behavior: "smooth" });
      }
    }
  }, [page, tableId]);
}
