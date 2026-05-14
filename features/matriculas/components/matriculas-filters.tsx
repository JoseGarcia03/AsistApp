"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import FilterSelect, { type FilterOption } from "@/components/forms/filter-select";

interface MatriculasFiltersProps {
  isSuperAdmin: boolean;
  instituciones: { id: string; name: string }[];
  anios: { id: string; name: string; institutionId: string }[];
  grupos: { id: string; name: string; institutionId: string }[];
  alumnos: { id: string; name: string; lastname: string; institutionId: string | null }[];
  hideGroupFilter?: boolean;
}

const STATUS_OPTIONS: FilterOption[] = [
  { value: "active", label: "Solo activas" },
  { value: "withdrawn", label: "Solo retiradas" },
  { value: "all", label: "Todas" },
];

const FILTER_DEFAULTS: Record<string, string> = {
  estado: "active",
  anio: "all",
  grupo: "all",
  alumno: "all",
  institucion: "all",
  search: "",
};

export default function MatriculasFilters({
  isSuperAdmin,
  instituciones,
  anios,
  grupos,
  alumnos,
  hideGroupFilter = false,
}: MatriculasFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const isInternalUpdate = useRef(false);

  const estado = searchParams.get("estado") ?? "active";
  const anio = searchParams.get("anio") ?? "all";
  const grupo = searchParams.get("grupo") ?? "all";
  const alumno = searchParams.get("alumno") ?? "all";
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
      if (value && value !== defaultValue) params.set(key, value);
      else params.delete(key);
    });

    params.delete("page");
    const queryString = params.toString();
    router.replace(`${pathname}${queryString ? `?${queryString}` : ""}`);
  }

  const filteredAnios =
    isSuperAdmin && institucion !== "all"
      ? anios.filter((item) => item.institutionId === institucion)
      : anios;

  const filteredGrupos =
    isSuperAdmin && institucion !== "all"
      ? grupos.filter((item) => item.institutionId === institucion)
      : grupos;

  const filteredAlumnos =
    isSuperAdmin && institucion !== "all"
      ? alumnos.filter((item) => item.institutionId === institucion)
      : alumnos;

  const institucionOptions: FilterOption[] = [
    { value: "all", label: "Todas las instituciones" },
    ...instituciones.map((item) => ({ value: item.id, label: item.name })),
  ];

  const anioOptions: FilterOption[] = [
    { value: "all", label: "Todos los anos" },
    ...filteredAnios.map((item) => ({ value: item.id, label: item.name })),
  ];

  const grupoOptions: FilterOption[] = [
    { value: "all", label: "Todos los grupos" },
    ...filteredGrupos.map((item) => ({ value: item.id, label: item.name })),
  ];

  const alumnoOptions: FilterOption[] = [
    { value: "all", label: "Todos los alumnos" },
    ...filteredAlumnos.map((item) => ({
      value: item.id,
      label: `${item.name} ${item.lastname}`,
    })),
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
          placeholder="Buscar alumno o grupo..."
          className="notion-input pl-9 pr-9"
          aria-label="Buscar matriculas"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-muted hover:bg-bg-muted hover:text-text-default"
            aria-label="Limpiar busqueda"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <FilterSelect
        value={estado}
        onChange={(value) => updateUrl({ estado: value })}
        options={STATUS_OPTIONS}
        ariaLabel="Filtrar por estado"
      />

      <FilterSelect
        value={anio}
        onChange={(value) => updateUrl({ anio: value })}
        options={anioOptions}
        ariaLabel="Filtrar por ano"
      />

      {!hideGroupFilter && (
        <FilterSelect
          value={grupo}
          onChange={(value) => updateUrl({ grupo: value })}
          options={grupoOptions}
          ariaLabel="Filtrar por grupo"
        />
      )}

      <FilterSelect
        value={alumno}
        onChange={(value) => updateUrl({ alumno: value })}
        options={alumnoOptions}
        ariaLabel="Filtrar por alumno"
      />

      {isSuperAdmin && (
        <FilterSelect
          value={institucion}
          onChange={(value) => updateUrl({ institucion: value })}
          options={institucionOptions}
          ariaLabel="Filtrar por institucion"
        />
      )}
    </div>
  );
}
