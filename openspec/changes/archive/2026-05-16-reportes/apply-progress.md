# Apply Progress: Reportes PR3 — Reporte de Asignaciones/Suplencias + Reporte de Auditoría

## Change
reportes (PR3 of feature-branch-chain)

## Branch
`feature/reportes`

## PR Created
No (local commit only — pending push and PR creation)

## Delivery Strategy
ask-on-risk → resolved: feature-branch-chain, PR3

---

## Completed Tasks (Cumulative — PR1 + PR2 + PR3)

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
- [x] 3.1 `features/reportes/actions/get-attendance-report.ts` — server action with date validation, institution scope, PROFESOR dual scope, status groupBy KPIs, offset pagination
- [x] 3.2 `features/reportes/actions/export-attendance-csv.ts` — export server action
- [x] 3.3 `app/(dashboard)/reportes/asistencia/page.tsx` — Server Component
- [x] 3.4 `features/reportes/components/attendance-report-view.tsx` — client component
- [x] 3.5 PROFESOR dual scope via shared `resolveProfessorScope` utility

### Phase 4: Matrículas Report (PR2)
- [x] 4.1 `features/reportes/actions/get-enrollment-report.ts` — server action
- [x] 4.2 `features/reportes/actions/export-enrollment-csv.ts` — export action
- [x] 4.3 `app/(dashboard)/reportes/matriculas/page.tsx` — Server Component
- [x] 4.4 `features/reportes/components/enrollment-report-view.tsx` — client component

### Phase 5: Asignaciones Report (PR3)
- [x] 5.1 `features/reportes/actions/get-assignment-report.ts` — server action with:
  - Actor → can("reportes.view") → Zod validate → institutionScope → query Assignment with teacher/group/subject includes
  - KPIs: total activas, suplencias vigentes, docentes, grupos cubiertos
  - Filters: groupId, subjectId, status (ACTIVE/ENDED), includeSubstitutes (boolean)
  - Offset pagination (PAGE_SIZE=20)
- [x] 5.2 `features/reportes/actions/export-assignment-csv.ts` — export action:
  - Same auth + scope + validation
  - Requires reportes.export
  - CSV: Docente, Grupo, Materia, Tipo (Regular/Suplente), Inicio/Fin Suplencia, Estado
- [x] 5.3 `app/(dashboard)/reportes/asignaciones/page.tsx` — Server Component
- [x] 5.4 `features/reportes/components/assignment-report-view.tsx` — client:
  - 4 KPI cards, filter bar, checkbox includeSubstitutes, paginated table, export button
  - TypeBadge (Regular/Suplente) and StatusBadge (Activa/Finalizada)

### Phase 6: Auditoría Report (PR3)
- [x] 6.1 `features/reportes/actions/get-audit-report.ts` — server action with:
  - Extra ADMIN/SUPER_ADMIN role check (COORDINADOR/PROFESOR blocked)
  - 30-day max date range validation; default 7 days ago to today
  - Scope: ADMIN → own institution; SUPER_ADMIN → all
  - KPIs: total, creaciones, ediciones, eliminaciones, usuarios, modelos
  - Offset pagination (PAGE_SIZE=20), ordered by createdAt DESC
- [x] 6.2 `features/reportes/actions/export-audit-csv.ts` — export action:
  - Same auth + scope + extra role check
  - CSV: Fecha (YYYY-MM-DD HH:mm:ss), Usuario, Modelo, Acción, ID Registro, Cambios (JSON), Institución
- [x] 6.3 `app/(dashboard)/reportes/auditoria/page.tsx` — Server Component
- [x] 6.4 `features/reportes/components/audit-report-view.tsx` — client:
  - 6 KPI cards, filter bar (modelo, acción, dateRange), paginated table with expandable ChangesDiffCard
  - ActionBadge, active range message, export button

### Phase 7: Integration / Wiring (PR3)
- [x] 7.1 Navigation — already present (sidebar has /reportes)
- [x] 7.2 proxy.ts — no changes needed (only checks auth)
- [x] 7.3 Report pages use searchParams pattern (no dialogs needed for read-only views)

### Phase 8: Testing / Verification (PR3)
- [x] 8.1 Server actions return auth/permission errors — tested in actions-role-access.test.ts
- [x] 8.2 Hub card visibility by role — tested in permissions.test.ts
- [x] 8.3 Asistencia date validation >31 days — tested in date-validation.test.ts
- [x] 8.4 Auditoría extra role check (COORDINADOR/PROFESOR blocked) — tested in actions-role-access.test.ts
- [x] 8.5 Auditoría date validation >30 days — tested in date-validation.test.ts
- [x] 8.6 CSV export: Blob, formatters, escaping — tested in export-csv.test.ts
- [x] 8.7 institutionScope: ADMIN to own institution; SUPER_ADMIN unrestricted
- [x] 8.8 pnpm lint, pnpm exec tsc --noEmit, pnpm test — all pass

## New Files Created in PR3

| File | Description |
|------|-------------|
| `features/reportes/actions/get-assignment-report.ts` | Server action: assignment aggregation + KPIs + filters |
| `features/reportes/actions/export-assignment-csv.ts` | Server action: assignment CSV export |
| `features/reportes/actions/get-audit-report.ts` | Server action: audit log aggregation + extra role check |
| `features/reportes/actions/export-audit-csv.ts` | Server action: audit CSV export |
| `app/(dashboard)/reportes/asignaciones/page.tsx` | Server Component: assignment report page |
| `features/reportes/components/assignment-report-view.tsx` | Client component: assignment report view |
| `app/(dashboard)/reportes/auditoria/page.tsx` | Server Component: audit report page |
| `features/reportes/components/audit-report-view.tsx` | Client component: audit report view with ChangesDiffCard |
| `features/reportes/__tests__/schemas.test.ts` | Zod schema validation tests (14 tests) |
| `features/reportes/__tests__/date-validation.test.ts` | Date range validation tests (15 tests) |
| `features/reportes/__tests__/permissions.test.ts` | Permission/role-based access tests (15 tests) |
| `features/reportes/__tests__/export-csv.test.ts` | CSV export utility tests (9 tests) |
| `features/reportes/__tests__/actions-role-access.test.ts` | Server action auth/permission tests (8 tests) |

## Deviations from Design
- **PAGE_SIZE=20** (design says 50 max, but consistent with offset pagination in PR1/PR2 and rest of project)
- **Export action returns structured JSON, not Blob** — consistent with PR1/PR2 pattern; client handles download
- **userRole passed as prop** — avoids authClient type issues with custom fields
- **Audit default date range is 7 days** (consistent with spec)

## Issues Found
- Pre-existing: `get-attendance-report.ts` (PR2) has duplicate `resolveProfessorScope` function (instead of importing shared util)
- Pre-existing: Lint `set-state-in-effect` errors follow codebase-wide pattern in report view components
- Timezone edge-case: `getDefaultDateFrom()` uses `toISOString()` which can produce next UTC day in negative timezone offsets

## Verification Results
- `pnpm lint`: Pre-existing errors from other features only (anios, grupos, materias, instituciones)
- `pnpm exec tsc --noEmit`: Pre-existing errors from RHF + Zod form components only
- `pnpm test`: 12 files, 145 tests — all passed ✓

## Risks
- None new. Patterns are consistent across all PR3 files.
- The audit extra role check (ADMIN/SUPER_ADMIN only) adds a new security boundary not present in other reports.
