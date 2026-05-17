# Tasks: Arreglar issues post-auditoría

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | 750–1050 |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR 1 (quick fixes) → PR 2 (instituciones skeletons + schema) → PR 3 (instituciones actions) → PR 4 (wiring) |
| Delivery strategy | ask-on-risk |
| Chain strategy | pending |

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: pending
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Quick fixes + form skeletons + tildes | PR 1 | ~150 lines; independent, trivial changes |
| 2 | Instituciones skeletons + schema dedup | PR 2 | ~150 lines; 3 new skeleton files + 1 edit |
| 3 | Instituciones actions (toggle, delete, impact) | PR 3 | ~500+ lines; 5 new files (biggest unit) |
| 4 | Instituciones wiring (get-row-actions + type cast) | PR 4 | ~60 lines; 1 new file + 2 edits |

---

## Phase 1: Quick fixes

- [x] **1.1** `app/(dashboard)/usuarios/page.tsx` — Add `deletedAt: null` to both `prisma.user.count` and `prisma.user.findMany` WHERE clauses
- [x] **1.2** `app/(dashboard)/usuarios/page.tsx` — Gate `<UsuariosHeaderActions />` with `{can(userRole, "usuarios.create") ? <UsuariosHeaderActions /> : undefined}`
- [x] **1.3** `features/asignaciones/components/asignacion-form-skeleton.tsx` — NEW: replicate `usuario-form-skeleton.tsx` pattern (2-column grid, 4 skeleton fields, submit buttons)
- [x] **1.4** `features/matriculas/components/matricula-form-skeleton.tsx` — NEW: same pattern as above
- [x] **1.5** `features/matriculas/actions/` — Fix tildes: replace `"invalido"` → `"inválido"`, `"Institucion"` → `"Institución"`, `"Ano"` → `"Año"` in all 4 action files

**Check**: `pnpm exec tsc --noEmit` passes; soft-deleted users hidden; button gated; skeletons load without errors

## Phase 2: Instituciones — skeleton files + schema dedup

- [ ] **2.1** `features/instituciones/components/institucion-form-skeleton.tsx` — NEW: follow `usuario-form-skeleton.tsx` pattern
- [ ] **2.2** `features/instituciones/components/instituciones-cards-skeleton.tsx` — NEW: follow `usuarios-cards-skeleton.tsx` pattern
- [ ] **2.3** `features/instituciones/components/instituciones-table-skeleton.tsx` — NEW: follow `usuarios-table-skeleton.tsx` pattern
- [ ] **2.4** `features/instituciones/actions/update-institution.ts` — Remove inline `institutionUpdateSchema` (lines 11-31); import from `@/lib/schemas/institution-form-schema` instead; clean up unused `z` import

**Check**: `pnpm exec tsc --noEmit` passes; skeletons render; update still works with shared schema

## Phase 3: Instituciones — actions and dialogs

- [ ] **3.1** `features/instituciones/actions/toggle-institution-active.ts` — NEW: follow `toggle-user-active.ts` pattern with institution-specific permission checks
- [ ] **3.2** `features/instituciones/components/institucion-toggle-dialog.tsx` — NEW: follow `usuario-toggle-dialog.tsx` pattern, adapt impact display for institutions
- [ ] **3.3** `features/instituciones/actions/delete-institution.ts` — NEW: follow `delete-alumno.ts` pattern (soft-delete with impact check)
- [ ] **3.4** `features/instituciones/components/institucion-delete-dialog.tsx` — NEW: follow `alumno-delete-dialog.tsx` pattern
- [ ] **3.5** `features/instituciones/actions/get-institution-impact.ts` — NEW: follow `get-alumno-impact.ts` pattern, count institution dependencies (users, groups, subjects, enrollments)

**Check**: `pnpm exec tsc --noEmit` passes; toggle/delete dialogs open and function; impact correctly shown

## Phase 4: Instituciones — wiring and row actions

- [ ] **4.1** `app/(dashboard)/instituciones/page.tsx` — Replace `as unknown as InstitutionRow[]` with proper Prisma inference type
- [ ] **4.2** `app/(dashboard)/instituciones/page.tsx` — Gate `<InstitucionesHeaderActions />` with `{can(userRole, "instituciones.manage") ? <InstitucionesHeaderActions /> : undefined}`; expose `userRole` from session
- [ ] **4.3** `features/instituciones/components/get-row-actions.ts` — NEW: follow `get-row-actions.ts` (usuarios) pattern; export `getInstitutionRowActions` with `RowAction[]`
- [ ] **4.4** `features/instituciones/components/institucion-row-menu.tsx` — Refactor to use `getInstitutionRowActions` instead of hardcoded edit button

**Check**: `pnpm exec tsc --noEmit` passes; row menu shows contextual actions; "Registrar institución" gated by permission

---

## Implementation Order

1. **Phase 1 first** — all independent, trivial changes that unblock the rest
2. **Phase 2** — skeleton files + schema cleanup (no runtime dependencies)
3. **Phase 3** — actions + dialogs (the meat of instituciones refactor)
4. **Phase 4** — wiring (depends on Phase 2 skeletons existing and Phase 3 actions/dialogs existing for get-row-actions to reference them)

Each phase is independently testable via `tsc --noEmit` and visual check. Phase 3 and 4 depend on Phase 2 files existing but have no runtime inter-dependency.

## Files created (new)

| File | Task |
|------|------|
| `features/asignaciones/components/asignacion-form-skeleton.tsx` | 1.3 |
| `features/matriculas/components/matricula-form-skeleton.tsx` | 1.4 |
| `features/instituciones/components/institucion-form-skeleton.tsx` | 2.1 |
| `features/instituciones/components/instituciones-cards-skeleton.tsx` | 2.2 |
| `features/instituciones/components/instituciones-table-skeleton.tsx` | 2.3 |
| `features/instituciones/actions/toggle-institution-active.ts` | 3.1 |
| `features/instituciones/components/institucion-toggle-dialog.tsx` | 3.2 |
| `features/instituciones/actions/delete-institution.ts` | 3.3 |
| `features/instituciones/components/institucion-delete-dialog.tsx` | 3.4 |
| `features/instituciones/actions/get-institution-impact.ts` | 3.5 |
| `features/instituciones/components/get-row-actions.ts` | 4.3 |

## Files modified (existing)

| File | Changes | Task |
|------|---------|------|
| `app/(dashboard)/usuarios/page.tsx` | +deletedAt filter, +gate HeaderActions | 1.1, 1.2 |
| `features/matriculas/actions/create-matricula.ts` | Fix tildes (3 lines) | 1.5 |
| `features/matriculas/actions/update-matricula.ts` | Fix tildes (3 lines) | 1.5 |
| `features/matriculas/actions/withdraw-matricula.ts` | Fix tildes (2 lines) | 1.5 |
| `features/matriculas/actions/get-matricula-impact.ts` | Fix tildes (1 line) | 1.5 |
| `features/instituciones/actions/update-institution.ts` | Replace inline schema with import | 2.4 |
| `app/(dashboard)/instituciones/page.tsx` | Fix type cast, gate HeaderActions | 4.1, 4.2 |
| `features/instituciones/components/institucion-row-menu.tsx` | Use get-row-actions | 4.4 |
