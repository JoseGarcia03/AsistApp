"use client";

import FilterSelect, { FilterOption } from "@/components/forms/filter-select";
import { Search, X } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";

interface AniosFiltersProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
}

const ESTADO_OPTIONS: FilterOption[] = [
  { value: "active", label: "Solo activos" },
  { value: "inactive", label: "Solo inactivos" },
  { value: "all", label: "Todos" },
];

const FILTER_DEFAULTS: Record<string, string> = {
  estado: "all",
  search: "",
};

export default function AniosFilters({
  isSuperAdmin,
  instituciones,
}: AniosFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInternalUpdate = useRef(false);

  const estado = searchParams.get("estado") ?? "all";
  const institucion = searchParams.get("institucion") ?? "all";

  useEffect(() => {
    if (isInternalUpdate.current) {
      isInternalUpdate.current = false;
      return;
    }
    setSearch(searchParams.get("search") ?? "");
  }, [searchParams]);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(() => {
      const currentUrlSearch = searchParams.get("search") ?? "";
      if (search.trim() === currentUrlSearch) return;

      isInternalUpdate.current = true;
      updateUrl({ search: search.trim() });
    }, 300);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function updateUrl(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      const defaultValue = FILTER_DEFAULTS[key] ?? "";
      if (value && value !== defaultValue) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    params.delete("page");
    const queryString = params.toString();
    router.replace(`${pathname}${queryString ? `?${queryString}` : ""}`);
  }

  const institucionOptions: FilterOption[] = [
    { value: "all", label: "Todas las instituciones" },
    ...instituciones.map((i) => ({ value: i.id, label: i.name })),
  ];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
      <div className="relative w-full sm:max-w-xs">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
          aria-hidden="true"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre..."
          className="notion-input pl-9 pr-9"
          aria-label="Buscar años escolares"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-muted hover:bg-bg-muted hover:text-text-default"
            aria-label="Limpiar búsqueda"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <FilterSelect
        value={estado}
        onChange={(value) => updateUrl({ estado: value })}
        options={ESTADO_OPTIONS}
        ariaLabel="Filtrar por estado"
      />

      {isSuperAdmin && (
        <FilterSelect
          value={institucion}
          onChange={(value) => updateUrl({ institucion: value })}
          options={institucionOptions}
          ariaLabel="Filtrar por institución"
        />
      )}
    </div>
  );
}
