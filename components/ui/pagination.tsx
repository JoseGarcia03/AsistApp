"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  itemName?: string;
  itemNamePlural?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  itemName = "resultado",
  itemNamePlural,
}: PaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Build URL preservando otros filtros
  function pageHref(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (page === 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    const qs = params.toString();
    return `${pathname}${qs ? `?${qs}` : ""}`;
  }

  // Calcular rango "Mostrando X-Y de Z"
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Si solo hay una página o ninguna, no mostramos paginación
  if (totalPages <= 1) {
    return (
      <div className="flex items-center justify-between text-xs text-text-secondary">
        <span>
          {totalItems === 0
            ? "Sin resultados"
            : `${totalItems} ${totalItems === 1 ? itemName : (itemNamePlural ?? `${itemName}s`)}`}
        </span>
      </div>
    );
  }

  // Generar lista de números de página con ellipsis
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-2 text-xs text-text-secondary sm:flex-row">
      <span>
        Mostrando {startItem}–{endItem} de {totalItems}
      </span>

      <div className="flex items-center gap-1">
        {/* Anterior */}
        {currentPage > 1 ? (
          <Link
            href={pageHref(currentPage - 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-muted hover:text-text-default"
            aria-label="Página anterior"
          >
            <ChevronLeft size={14} />
          </Link>
        ) : (
          <span
            className="inline-flex h-7 w-7 items-center justify-center text-text-disabled"
            aria-hidden="true"
          >
            <ChevronLeft size={14} />
          </span>
        )}

        {/* Números */}
        {pageNumbers.map((item, idx) =>
          item === "..." ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-7 w-7 items-center justify-center text-text-disabled"
            >
              …
            </span>
          ) : (
            <Link
              key={item}
              href={pageHref(item)}
              aria-current={item === currentPage ? "page" : undefined}
              className={`inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 ${
                item === currentPage
                  ? "bg-bg-muted font-medium text-text-default"
                  : "text-text-secondary hover:bg-bg-muted hover:text-text-default"
              }`}
            >
              {item}
            </Link>
          ),
        )}

        {/* Siguiente */}
        {currentPage < totalPages ? (
          <Link
            href={pageHref(currentPage + 1)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-secondary hover:bg-bg-muted hover:text-text-default"
            aria-label="Página siguiente"
          >
            <ChevronRight size={14} />
          </Link>
        ) : (
          <span
            className="inline-flex h-7 w-7 items-center justify-center text-text-disabled"
            aria-hidden="true"
          >
            <ChevronRight size={14} />
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Genera la lista de páginas con ellipsis.
 * Ejemplos:
 *   total=5, current=1  → [1, 2, 3, 4, 5]
 *   total=10, current=1 → [1, 2, 3, "...", 10]
 *   total=10, current=5 → [1, "...", 4, 5, 6, "...", 10]
 *   total=10, current=10 → [1, "...", 8, 9, 10]
 */
function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [1];

  if (current > 3) pages.push("...");

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (current < total - 2) pages.push("...");
  pages.push(total);

  return pages;
}
