# Proposal: Asistencia (Attendance)

## Intent

Teachers need to mark daily attendance for 30–40 students per group, fast, from their phone. Today they lack digital tools — paper lists or mental tracking. This feature gives PROFESOR a 7-day window to register attendance with auto-save + optimistic updates, and ADMIN/COORD full-school-year access with edit-reason enforcement. Attendance data unlocks dashboards, reports, and justification workflows.

## Scope

### In Scope

1. **Session Panel** — PROFESOR sees today's assignments with attendance summary
2. **Take Attendance** — Student list per assignment, status chips, "Mark all PRESENT", auto-save with optimistic updates + debounce
3. **Date selector** — 7-day window for PROFESOR, full school year for ADMIN/COORD
4. **Edit dialog** — with `editReason` required for ADMIN/COORD on past records
5. **School year lock** — block modifications for closed school years
6. **Prisma migration** — add `editReason: String?` to Attendance model
7. **Navigation** — `/asistencia` already wired, build both page views

### Out of Scope

- Attendance dashboard/statistics
- Reports or export
- Justification workflow UI
- Configuration screens

## Approach

**Feature structure** mirrors existing: `features/asistencia/{actions,components}/` + `app/(dashboard)/asistencia/`.

| Layer | Files |
|-------|-------|
| Actions | `create-attendance.ts`, `update-attendance.ts`, `get-assignment-session.ts` |
| Components | `SessionPanel`, `AttendanceTable`, `StatusChip`, `DateNavigator`, `EditAttendanceDialog`, `MarkAllPresentButton` |
| Pages | `app/(dashboard)/asistencia/page.tsx` (session panel), `asistencia/[assignmentId]/page.tsx` (take attendance) |
| Schema | `editReason` field on Attendance, Zod schemas in `lib/schemas/` |

**Data flow**: `get-assignment-session` fetches enrollment roster + existing attendance records for a date → client renders chips → chip change triggers debounced (500ms) optimistic update via `update-attendance` (upsert based on `@@unique` composite key) → server validates window/permissions/school year → audit log.

**Key decisions**:
- Auto-save via individual `update-attendance` calls (not bulk submit) — mobile UX priority
- `editReason` enforced server-side in `update-attendance`, not client
- Date normalized to midnight UTC in server action
- School year check: join Assignment → SchoolYear, compare `date` against `startDate`/`endDate`, reject if closed

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| 30-40 students × auto-save = N+1 DB calls | Medium | Debounce 500ms, one Prisma upsert per change, no bulk endpoint needed |
| School year boundary edge (date on boundary) | Low | Validation: `startDate <= date <= endDate AND schoolYear.active` |
| `editReason` accidentally optional for admin | Low | Enforce `editReason` at action level (not schema), only for `edit_past` permission holders |
| Optimistic update + race condition | Low | Optimistic on client; server is source of truth, revert on error |

## Rollback Plan

1. Revert Prisma migration (`prisma migrate dev --create-only` then roll back the file)
2. Delete `openspec/changes/asistencia-feature/` (including `features/asistencia/`)
3. Remove nav/page route if created
4. Drop migration from migration log

## Dependencies

- Prisma migration (add `editReason` to Attendance)
- No external packages

## Success Criteria

- [ ] PROFESOR sees today's assignments with attendance count
- [ ] Chip change saves within 1s (debounce + optimistic)
- [ ] PROFESOR can't mark/edit dates outside 7-day window
- [ ] ADMIN/COORD can edit any date in active school year
- [ ] ADMIN/COORD prompted for `editReason` on past records
- [ ] Closed school year blocks all modifications
- [ ] Audit log entries for each create/update

## Capabilities

### New Capabilities

- `attendance-marking`: Daily attendance registration per assignment+student+date with status selection, auto-save, and role-based time windows
- `attendance-edit-past`: Edit attendance records outside today, with `editReason` enforcement for authorized roles

### Modified Capabilities

- None
