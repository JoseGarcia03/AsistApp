import { FilterOption } from "@/components/inputs/filter-select";

export const ROLE_OPTIONS: FilterOption[] = [
  { value: "all", label: "Todos los roles" },
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN", label: "Admin" },
  { value: "COORDINADOR", label: "Coordinador" },
  { value: "PROFESOR", label: "Profesor" },
];

export const STATUS_OPTIONS: FilterOption[] = [
  { value: "active", label: "Solo activos" },
  { value: "inactive", label: "Solo inactivos" },
  { value: "all", label: "Todos" },
];
