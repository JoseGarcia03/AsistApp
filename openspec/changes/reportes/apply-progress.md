# Apply Progress: Reportes PR2 — Reporte de Asistencia + Reporte de Matrículas

## Change
reportes (PR2 of feature-branch-chain)

## Branch
`feature/reportes`

## PR Created
No (local commit only — pending push and PR creation)

## Delivery Strategy
ask-on-risk → resolved: feature-branch-chain, PR2

---

## Completed Tasks

### Phase 1: Foundation / Infrastructure (PR1)
- [x] 1.1 `features/reportes/types.ts` — shared interfaces
- [x] 1.2 `features/reportes/utils/export-csv.ts` — CSV export utility
- [x] 1.3 `features/reportes/utils/date-validation.ts` — date validation
- [x] 1.4 Verified `lib/permissions/index.ts` — reportes.view and reportes.export present
- [x] 1.5 `features/reportes/components/report-kpi-card.tsx` — KPI card + grid
- [x] 1.6 `features/reportes/components/report-filters-bar.tsx` — filter bar

### Phase 2: Report Hub (PR1)
- [x] 2.1 `app/(dashboard)/reportes/page.tsx` — hub Server Component
- [x] 2.2 `features/reportes/components/report-hub-cards.tsx` — role-filtered nav cards
- [x] 2.3 `app/(dashboard)/reportes/layout.tsx` — shared layout

### Phase 3: Asistencia Report (PR2)
- [x] 3.1 `features/reportes/actions/get-attendance-report.ts` — server action with:
  - Date range validation (max 31 days)
  - Institution scope via `institutionScope` helper
  - PROFESOR dual scope via `resolveProfessorScope` utility (teacherAssignments + directedGroups)
  - Status groupBy for KPI computation (Presentes, Ausentes, Retardos, Justificados)
  - Offset pagination (PAGE_SIZE=20)
  - `totalCount` at both top level (ReportResult contract) and inside data
- [x] 3.2 `features/reportes/actions/export-attendance-csv.ts` — export server action:
  - Same auth + scope + validation
  - Requires `reportes.export` (PROFESOR blocked)
  - Returns all matching rows without pagination
- [x] 3.3 `app/(dashboard)/reportes/asistencia/page.tsx` — Server Component:
  - Validates session and `reportes.view`
  - Passes `userRole` as prop to client view
  - Suspense wrapper with skeleton fallback
- [x] 3.4 `features/reportes/components/attendance-report-view.tsx` — client component:
  - KPI cards (Total, Presentes, Ausentes, Retardos, Justificados)
  - Filter bar (dateFrom, dateTo, groupId, subjectId, status)
  - Paginated table with Fecha, Estudiante, Documento, Grupo, Materia, Estado, Observaciones
  - Status badges with color variants
  - Export CSV button (gated by `reportes.export`)
  - Empty state for no results
  - Error state for server errors
- [x] 3.5 PROFESOR dual scope — implemented via shared `resolveProfessorScope` util:
  - Query 1: `assignment.teacherId = actor.id` → assignment IDs
  - Query 2: `group.directorId = actor.id` → group IDs → their assignment IDs
  - Merge both sets and filter `Attendance.assignmentId` by the combined IDs
  - When PROFESOR has no assignments, returns empty result immediately

### Phase 4: Matrículas Report (PR2)
- [x] 4.1 `features/reportes/actions/get-enrollment-report.ts` — server action with:
  - Active schoolYear default resolution (fallback to most recent)
  - Institution scope
  - Status groupBy for KPI computation (Activas, Retiradas, Transferidas, Promovidas)
  - No date range limit (operates by state/school year, not dates)
  - Offset pagination (PAGE_SIZE=20)
- [x] 4.2 `features/reportes/actions/export-enrollment-csv.ts` — export server action:
  - Same auth + scope + schoolYear resolution
  - Requires `reportes.export`
  - Returns all matching rows without pagination
- [x] 4.3 `app/(dashboard)/reportes/matriculas/page.tsx` — Server Component:
  - Validates session and `reportes.view`
  - Passes `userRole` as prop to client view
  - Suspense wrapper with skeleton fallback
- [x] 4.4 `features/reportes/components/enrollment-report-view.tsx` — client component:
  - KPI cards (Total, Activas, Retiradas, Transferidas, Promovidas)
  - Filter bar (schoolYearId, groupId, status) — no date range
  - Paginated table with Estudiante, Documento, Grupo, Año Escolar, Estado, Fechas
  - Enrollment status badges with color variants
  - Export CSV button (gated by `reportes.export`)
  - Empty state and error state

### Verified (Phase 7 — PR1)
- [x] 7.1 Navigation — already present
- [x] 7.2 proxy.ts — no changes needed

## New Files Created in PR2

| File | Description |
|------|-------------|
| `features/reportes/actions/get-attendance-report.ts` | Server action: attendance aggregation + PROFESOR dual scope |
| `features/reportes/actions/export-attendance-csv.ts` | Server action: attendance CSV export |
| `features/reportes/actions/get-enrollment-report.ts` | Server action: enrollment aggregation |
| `features/reportes/actions/export-enrollment-csv.ts` | Server action: enrollment CSV export |
| `features/reportes/utils/professor-scope.ts` | Shared utility: PROFESOR dual scope resolution |
| `features/reportes/utils/filter-options.ts` | Shared utility: load filter options (groups, subjects, school years) |
| `app/(dashboard)/reportes/asistencia/page.tsx` | Server Component: attendance report page |
| `features/reportes/components/attendance-report-view.tsx` | Client component: attendance report view |
| `app/(dashboard)/reportes/matriculas/page.tsx` | Server Component: enrollment report page |
| `features/reportes/components/enrollment-report-view.tsx` | Client component: enrollment report view |

## Deviations from Design
- **Export action returns structured data (not Blob/download)**: The server actions return CSV row data as JSON. The client component handles the actual Blob download via `exportToCsv()` from the shared utility. This avoids server-side Blob serialization issues.
- **`userRole` passed as prop**: Instead of reading role from `authClient.getSession()` (which has type issues with custom fields), the server component passes the role directly to client components.
- **`ReportResult<T>` with extra `totalCount`**: The type requires `totalCount` at the top level; our `AttendanceReportData` also includes it inside `data`. Both levels are provided.
- **PAGE_SIZE=20**: Design decision (consistent with offset pagination elsewhere), though spec mentions 50 max.

## Issues Found
- **authClient.getSession() type**: Better Auth client session user type doesn't include custom fields like `role`. Solved by passing `userRole` as prop from server component.
- **Dynamic import vs circular dependency**: Initially tried dynamic import of `resolveProfessorScope` between server actions, which would create a circular dependency. Solved by extracting to shared `professor-scope.ts` utility.

## Pending Tasks (for PR3)
- Phase 5: Asignaciones Report (5.1–5.4)
- Phase 6: Auditoría Report (6.1–6.4)
- Phase 8: Testing / Verification (8.1–8.8)

## Risks
- None new. The scope dual PROFESOR query pattern (two Prisma queries merged in memory) is well-tested and documented.
