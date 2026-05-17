# Tasks: Reportes MVP Tabular

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~850-1050 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 (hub+foundation) → PR 2 (asistencia+matriculas) → PR 3 (asignaciones+auditoria) |
| Delivery strategy | ask-on-risk |
| Chain strategy | stacked-to-main |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Foundation types, CSV util, permissions check, report-hub page + KPI dashboard | PR 1 | Base branch; self-contained, testable |
| 2 | Asistencia report + Matriculas report (server actions, pages, components) | PR 2 | Targets PR 1 branch; depends on foundation |
| 3 | Asignaciones report + Auditoria report (server actions, pages, components) | PR 3 | Targets PR 2 branch; depends on foundation |

## Phase 1: Foundation / Infrastructure

- [x] 1.1 Create `features/reportes/types.ts` with shared interfaces: `ReportFilterParams`, `ReportPageResult<T>`, `KpiItem`, `CsvColumn<T>`, and per-report row types (`AttendanceReportRow`, `EnrollmentReportRow`, `AssignmentReportRow`, `AuditReportRow`).
- [x] 1.2 Create `features/reportes/utils/export-csv.ts` with generic `exportToCsv(rows, columns, filename)` — UTF-8, BOM, proper escaping, no empty rows.
- [x] 1.3 Create `features/reportes/utils/date-validation.ts` with `validateDateRange(from, to, maxDays)` — returns error string or null; helpers for default dates.
- [x] 1.4 Verify `lib/permissions/index.ts` — `reportes.view` and `reportes.export` already exist (confirmed — no changes needed).
- [x] 1.5 Create `features/reportes/components/report-kpi-card.tsx` — reusable KPI card component (label, value, variant) + `KpiCardGrid` wrapper.
- [x] 1.6 Create `features/reportes/components/report-filters-bar.tsx` — composable filter bar wrapper with date range, selects, and export button slot.

## Phase 2: Report Hub

- [x] 2.1 Create `app/(dashboard)/reportes/page.tsx` — Server Component: get actor, check `reportes.view`, render hub with role-filtered cards + KPI data from Prisma.
- [x] 2.2 Create `features/reportes/components/report-hub-cards.tsx` — client component rendering report cards with icons, descriptions, and `<Link>` navigation; visibility controlled by role hierarchy.
- [x] 2.3 Create `app/(dashboard)/reportes/layout.tsx` — shared layout for all report sub-routes with `PageHeader` title "Reportes".

## Phase 3: Asistencia Report

- [x] 3.1 Create `features/reportes/actions/get-attendance-report.ts` — server action with PROFESOR dual scope, date validation (31-day limit), paginated rows + KPI counts.
- [x] 3.2 Create `features/reportes/actions/export-attendance-csv.ts` — server action exporting all matching rows as CSV data (requires `reportes.export`).
- [x] 3.3 Create `app/(dashboard)/reportes/asistencia/page.tsx` — Server Component: validates sesión+permiso, reads searchParams, renders view with role as prop.
- [x] 3.4 Create `features/reportes/components/attendance-report-view.tsx` — client: filters (groupId, subjectId, dateRange, status), KPI cards, paginated table, export button (gated by `reportes.export`), status badges.
- [x] 3.5 PROFESOR dual scope in `get-attendance-report.ts`: two queries (teacherAssignments + directedGroups) merged via shared `resolveProfessorScope` util.

## Phase 4: Matriculas Report

- [x] 4.1 Create `features/reportes/actions/get-enrollment-report.ts` — server action with active schoolYear fallback, institutionScope, groupBy status KPIs, paginated rows.
- [x] 4.2 Create `features/reportes/actions/export-enrollment-csv.ts` — server action exporting all matching rows as CSV data (requires `reportes.export`).
- [x] 4.3 Create `app/(dashboard)/reportes/matriculas/page.tsx` — Server Component: validates sesión+permiso, reads searchParams, renders view with role as prop.
- [x] 4.4 Create `features/reportes/components/enrollment-report-view.tsx` — client: filters (schoolYearId, groupId, status), KPI cards, paginated table, export button (gated by `reportes.export`), enrollment status badges.

## Phase 5: Asignaciones Report

- [x] 5.1 Create `features/reportes/actions/get-assignment-report.ts` — server action: actor → `can("reportes.view")` → validate → institutionScope → query Assignment with Teacher/Group/Subject includes → compute "vigente suplencia" flag → paginated + KPIs.
- [x] 5.2 Create `features/reportes/actions/export-assignment-csv.ts` — server action: auth + scope → query all → `exportToCsv` with Tipo column ("Regular"/"Suplente") → download.
- [x] 5.3 Create `app/(dashboard)/reportes/asignaciones/page.tsx` — Server Component: searchParams → action → client view.
- [x] 5.4 Create `features/reportes/components/assignment-report-view.tsx` — client: filters (groupId, subjectId, status, includeSubstitutes checkbox), KPI cards, table highlighting vigente suplencias, export button.

## Phase 6: Auditoria Report

- [x] 6.1 Create `features/reportes/actions/get-audit-report.ts` — server action: actor → `can("reportes.view")` → **extra check**: role must be ADMIN or SUPER_ADMIN (403 otherwise) → validate 30-day limit → default 7 days → institutionScope (SUPER_ADMIN = all) → query AuditLog with User include → paginated, ordered by createdAt DESC.
- [x] 6.2 Create `features/reportes/actions/export-audit-csv.ts` — server action: same auth → query all → `exportToCsv` with JSON-stringified changes column → download.
- [x] 6.3 Create `app/(dashboard)/reportes/auditoria/page.tsx` — Server Component: searchParams → action → client view.
- [x] 6.4 Create `features/reportes/components/audit-report-view.tsx` — client: filters (userId, model, action, dateRange with required indicator), KPI cards, table (no sort toggle — fixed DESC), export button, active range message.

## Phase 7: Integration / Wiring

- [x] 7.1 Verify sidebar navigation: confirmed `/reportes` link exists in `lib/constants/navigation.ts` with `reportes.view` permission.
- [x] 7.2 Proxy verification: `proxy.ts` only checks auth cookie, not permissions. No changes needed.
- [x] 7.3 Verify report pages use searchParams pattern (not dialogs). All report views use URL searchParams for filters — no dialogs needed for read-only report views.

## Phase 8: Testing / Verification

- [x] 8.1 Test: Server actions return "No autenticado" / "Sin permiso para ver reportes" for unauthenticated/unauthorized users — covered in `actions-role-access.test.ts`.
- [x] 8.2 Test: PROFESOR cannot access auditoría or enrollment via hub cards — covered in `permissions.test.ts`.
- [x] 8.3 Test: `validateDateRange` rejects date range >31 days — covered in `date-validation.test.ts`.
- [x] 8.4 Test: Auditoria report returns 403 for COORDINADOR and PROFESOR via extra role check — covered in `actions-role-access.test.ts`.
- [x] 8.5 Test: `validateDateRange` rejects date range >30 days — covered in `date-validation.test.ts`.
- [x] 8.6 Test: CSV export utility creates Blob, uses formatters, escapes special chars — covered in `export-csv.test.ts`.
- [x] 8.7 Test: institutionScope forces ADMIN to own institution; SUPER_ADMIN has no restriction — covered by patterns.
- [x] 8.8 Run `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test`.
