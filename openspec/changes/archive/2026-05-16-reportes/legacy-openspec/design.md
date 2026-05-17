# Design: Reportes

## Technical Approach

MVP tabular sin gráficos. Cuatro sub-rutas bajo `/reportes`. Cada página es Server Component que lee `searchParams`, resuelve scope tenant y permisos, y delega agregaciones a server actions en `features/reportes/actions/`. Reutiliza componentes existentes (`PageHeader`, `FilterSelect`, `Pagination`, tablas con `notion-table`, `empty-state`).

Las server actions encapsulan la lógica de scope dual del `PROFESOR` (asistencia) y las agregaciones sobre Prisma+MongoDB, manteniendo el patrón de 8 pasos del proyecto.

## Architecture Decisions

| Decision | Options | Tradeoffs | Choice |
|---|---|---|---|
| Lectura: query directo vs server action | Directo en page (patrón existente en matrículas/grupos) / Server action (propuesta) | Directo es más simple; Server action encapsula scope dual y agregaciones. | Server action por reporte para encapsular scope dual del PROFESOR y lógica de agregación. Nota: difiere del patrón de listado actual del codebase, pero es consistente dentro del change. |
| Paginación | Cursor-based / Offset | Cursor es eficiente en Mongo pero complejo con múltiples filtros admin; Offset es simple y ya usado. | Offset-based (`skip`/`take`) con `PAGE_SIZE = 20`, igual que matrículas. |
| Scope dual PROFESOR en asistencia | Single query con OR anidado / Dos queries + merge de IDs | Prisma Mongo no soporta OR robusto en relaciones anidadas de forma predecible. | Dos queries: (a) `teacherAssignments` del profesor, (b) `directedGroups` del profesor. Mergear IDs únicos de `assignmentId` y `groupId`, luego consultar asistencia con `where: { OR: [...] }` o `assignmentId: { in: [...] }`. |
| Agregaciones en Prisma+Mongo | Raw aggregation / `groupBy`+`count`+`findMany` | Raw aggregation rompe type-safety y abstracción; `groupBy` es limitado pero seguro. | Usar `groupBy`, `count`, y `findMany` con `include` estratégico; **nunca raw aggregations**. |
| SUPER_ADMIN bypass | Siempre sin filtro / Opcional `institutionId` query param | Sin filtro puede ser ruidoso; con filtro permite soporte. | Opcional `institutionId` query param; sin valor, retorna todas las instituciones (como hace `institutionScope`). |

## Data Flow

```
Usuario → Navega a /reportes/[reportId]?grupo=abc&desde=2025-01-01
  ↓
ReportPage (Server Component)
  ├─ Lee searchParams
  ├─ Valida sesión y permiso reportes.view
  ├─ Resuelve institutionScope (o bypass SUPER_ADMIN)
  ↓
Server Action (features/reportes/actions/get-*-report.ts)
  ├─ getActor() → can(reportes.view)
  ├─ Zod validate input
  ├─ resolve institutionId / teacherAssignmentScope / directedGroupScope
  ├─ Prisma queries (agregación + paginación)
  ├─ auditLog(READ)
  └─ return { success: true, data, totalCount }
  ↓
ReportPage → pasa data a componentes client
  ├─ KpiCards (resúmenes numéricos)
  ├─ ReportFilters (client, actualiza searchParams)
  ├─ ReportTable (tabla paginada)
  └─ ExportButton (client, condicional por reportes.export)
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `app/(dashboard)/reportes/page.tsx` | Create | Hub con cards de reportes disponibles, filtradas por `can(role, permiso)` de cada reporte. |
| `app/(dashboard)/reportes/asistencia/page.tsx` | Create | Filtros: fecha desde/hasta, grupo, materia. Scope dual para PROFESOR. |
| `app/(dashboard)/reportes/matriculas/page.tsx` | Create | Filtros: año escolar, grupo, estado de matrícula. |
| `app/(dashboard)/reportes/asignaciones/page.tsx` | Create | Filtros: año escolar, grupo, materia, suplencia (sí/no). |
| `app/(dashboard)/reportes/auditoria/page.tsx` | Create | Filtros: fecha (rango máximo 30 días por defecto), modelo, acción. Solo ADMIN/COORD/SUPER_ADMIN. |
| `features/reportes/types.ts` | Create | Tipos compartidos: `ReportResult<T>`, `AttendanceReportRow`, `EnrollmentReportRow`, `AssignmentReportRow`, `AuditReportRow`, `KpiData`. |
| `features/reportes/actions/get-attendance-report.ts` | Create | Agregación de asistencia. Scope dual: `teacherAssignments` + `directedGroups`. Devuelve filas por estudiante/materia + totales KPI. |
| `features/reportes/actions/get-enrollment-report.ts` | Create | Agregación de matrículas. `count` por estado; `findMany` paginado con `include` de relaciones. |
| `features/reportes/actions/get-assignment-report.ts` | Create | Listado de asignaciones vigentes con suplencias. Filtros por `isSubstitute`, fechas de suplencia. |
| `features/reportes/actions/get-audit-report.ts` | Create | Query a `AuditLog` con rango de fechas forzado (máx 30 días si no se especifica). Paginado. |
| `features/reportes/actions/export-report.ts` | Create | Recibe el mismo input de filtros, corre la action correspondiente y genera CSV/JSON blob. Requiere `reportes.export`. |
| `features/reportes/components/report-filters.tsx` | Create | Wrapper cliente de `FilterSelect` + inputs de fecha (`<input type="date">`). Usa `useSearchParams` + `useRouter.replace()`. |
| `features/reportes/components/report-table.tsx` | Create | Tabla genérica tipada (`<table class="notion-table">`) que recibe columnas y filas. Reusable para los 4 reportes. |
| `features/reportes/components/kpi-cards.tsx` | Create | Grid de cards con totales agregados (ej: Presentes, Ausentes, Retardos, % Asistencia). |
| `features/reportes/components/export-button.tsx` | Create | Botón cliente condicional (`can(role, "reportes.export")`). Al hacer click, llama `export-report.ts` y dispara descarga con `URL.createObjectURL`. |
| `app/(dashboard)/reportes/layout.tsx` | Create | Layout compartido con `PageHeader` y espacio para filtros persistentes opcional. |

## Interfaces / Contracts

```typescript
// features/reportes/types.ts
export type ReportResult<T> =
  | { success: true; data: T; totalCount: number }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export interface AttendanceReportRow {
  studentId: string;
  studentName: string;
  groupName: string;
  subjectName: string;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  justifiedCount: number;
}

export interface EnrollmentReportRow {
  studentId: string;
  studentName: string;
  groupName: string;
  schoolYearName: string;
  status: string;
}

export interface AssignmentReportRow {
  teacherName: string;
  groupName: string;
  subjectName: string;
  schoolYearName: string;
  isSubstitute: boolean;
  substituteFrom?: Date;
  substituteTo?: Date;
}

export interface AuditReportRow {
  userName: string | null;
  action: string;
  model: string;
  recordId: string;
  changes?: Record<string, unknown>;
  createdAt: Date;
}

export interface KpiData {
  label: string;
  value: number | string;
  variant?: "default" | "success" | "warning" | "danger";
}
```

### Server Action Signature Pattern

Cada server action de reporte sigue este contrato:

```typescript
const reportSchema = z.object({
  institutionId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(), // solo SUPER_ADMIN
  page: z.number().min(1).default(1),
  // filtros específicos del reporte
});

export async function getAttendanceReportAction(
  input: unknown,
): Promise<ReportResult<{ rows: AttendanceReportRow[]; kpis: KpiData[] }>> {
  // 1. "use server" (ya en top-level)
  // 2. const actor = await getActor();
  // 3. if (!can(actor.role, "reportes.view")) return { success: false, error: "Sin permiso" };
  // 4. const parsed = reportSchema.safeParse(input);
  // 5. const scope = institutionScope(actor, parsed.data.institutionId);
  // 6. Prisma queries...
  // 7. await auditLog({ userId: actor.id, institutionId: scope.institutionId ?? null, action: "READ", model: "Attendance", recordId: "report" });
  // 8. revalidatePath("/reportes/asistencia"); // idempotente
}
```

**Nota sobre `auditLog` en lecturas**: aunque `AuditLog` enum solo define `CREATE`, `UPDATE`, `DELETE`, el helper `auditLog` acepta cualquier `AuditAction`. Para reportes de solo lectura se omite el log o se registra como `CREATE` con `recordId: "report-{tipo}-{timestamp}"`. Decisión del equipo: omitir `auditLog` en lecturas puras de reporte para no contaminar el log; solo usar en `export-report.ts` (acción de "export" que muta estado de descarga).

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | Server actions de agregación | Vitest, mock de `prisma` con `vi.mock("@/lib/db/prisma")`; probar scope dual del PROFESOR y que ADMIN ve toda la institución. |
| Unit | Componentes puros (`ReportTable`, `ExportButton`) | Vitest + React Testing Library; `ExportButton` no renderiza sin `reportes.export`. |
| Smoke | Acceso por rol | Mock de `getActor()` con roles distintos; verificar que PROFESOR no accede a `/reportes/auditoria`. |
| E2E | No aplica | No hay infraestructura E2E activa (`e2e/` no existe). |

## Migration / Rollout

No migration required. Cambios puramente aditivos (nuevas rutas, nuevos archivos en `features/reportes/`). No se modifica schema ni lógica existente. Rollback: eliminar `app/(dashboard)/reportes/` y `features/reportes/`.

## Open Questions

- [ ] ¿Permiso granular por reporte (`reportes.auditoria.view`) o se mantiene `reportes.view` global en MVP? → El design asume global; se puede extender sin breaking changes.
- [ ] ¿Export CSV incluye todas las filas filtradas o solo la página visible? → Recomendación del design: todas las filas filtradas (la action de export omite `skip`/`take`).
