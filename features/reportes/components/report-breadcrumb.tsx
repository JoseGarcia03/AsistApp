// features/reportes/components/report-breadcrumb.tsx
"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface ReportBreadcrumbProps {
  currentLabel: string;
}

/**
 * Breadcrumb simple para reportes.
 * Inicio > Reportes > [Nombre del reporte actual]
 */
export default function ReportBreadcrumb({ currentLabel }: ReportBreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-text-secondary">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link
            href="/reportes"
            className="hover:text-text-default hover:underline"
          >
            Reportes
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={12} />
        </li>
        <li className="font-medium text-text-default" aria-current="page">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
}
