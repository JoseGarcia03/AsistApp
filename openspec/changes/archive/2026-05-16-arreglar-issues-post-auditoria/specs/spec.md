# Delta: arreglar-issues-post-auditoria

## Purpose

8 corrective fixes from CRUD audit against usuarios baseline. All are consistency bugs, missing skeletons, permission gates, or typos — no behavior or capability changes.

---

## 1. Soft-delete filter in usuarios query

**FR**: Both `prisma.user.count` and `prisma.user.findMany` SHALL add `deletedAt: null` to the WHERE clause.

**NFR**: No performance impact — `deletedAt` is already indexed.

**AC**: Soft-deleted users are invisible in list and excluded from pagination count. Verified via manual test: soft-delete a user, refresh page, confirm absent.

**File**: `app/(dashboard)/usuarios/page.tsx`

| Scenario | GIVEN | WHEN | THEN |
|----------|-------|------|------|
| Happy: soft-deleted hidden | user has `deletedAt != null` | page loads | user NOT in list, NOT in totalCount |
| Happy: normal visible | user has `deletedAt = null` | page loads | user appears normally |

---

## 2. Gate usuarios HeaderActions by permission

**FR**: `<UsuariosHeaderActions />` SHALL render ONLY when `can(userRole, "usuarios.create")` is true. Otherwise pass `action={undefined}` to `<PageHeader>`.

**NFR**: Zero-cost boolean guard, no extra renders.

**AC**: "Nuevo usuario" button visible for roles with `usuarios.create`, hidden otherwise.

**File**: `app/(dashboard)/usuarios/page.tsx`

| Scenario | GIVEN | WHEN | THEN |
|----------|-------|------|------|
| Happy: has perm | `can(userRole, "usuarios.create")` true | page renders | button visible |
| Edge: no perm | `can(userRole, "usuarios.create")` false | page renders | button absent |

---

## 3. Form skeletons for asignaciones and matrículas

**FR**: `asignacion-form-skeleton.tsx` and `matricula-form-skeleton.tsx` MUST exist, following `usuario-form-skeleton.tsx` pattern — `<Skeleton>` grid matching form field layout.

**NFR**: Skeleton height ≈ form height to prevent layout shift.

**AC**: Dialog shows skeleton during loading, no import errors, `tsc --noEmit` passes.

**Files**: `features/asignaciones/components/asignacion-form-skeleton.tsx`, `features/matriculas/components/matricula-form-skeleton.tsx`

| Scenario | GIVEN | WHEN | THEN |
|----------|-------|------|------|
| Happy: load state | dialog opens, data loading | dialog renders | skeleton with matching fields |

---

## 4. Refactor instituciones to baseline

**FR**: Create 9 files matching usuarios baseline:

| File | Pattern source |
|------|---------------|
| `institucion-form-skeleton.tsx` | `usuario-form-skeleton.tsx` |
| `instituciones-cards-skeleton.tsx` | `usuarios-cards-skeleton.tsx` |
| `instituciones-table-skeleton.tsx` | `usuarios-table-skeleton.tsx` |
| `institucion-toggle-dialog.tsx` | `usuario-toggle-dialog.tsx` |
| `institucion-delete-dialog.tsx` | Similar pattern, impact-aware |
| `institucion-toggle-action.ts` | `toggle-user-active.ts` |
| `institucion-delete-action.ts` | Similar pattern, impact-aware |
| `institucion-impact-action.ts` | `get-user-impact.ts` |
| `get-row-actions.ts` | `get-row-actions.ts` (usuarios) |

Additionally:
- **Schema dedup**: Replace inline `institutionUpdateSchema` in `update-institution.ts` with `import { institutionUpdateSchema } from "@/lib/schemas/institution-form-schema"`
- **Type cast**: Remove `as unknown as InstitutionRow[]` — use proper Prisma inference
- **Gate**: `<InstitucionesHeaderActions />` SHALL render only when `can(userRole, "instituciones.manage")`

**AC**: Full baseline replicado; `tsc --noEmit` passes; "Registrar institución" button gated.

**Files**: Multiple in `features/instituciones/actions/`, `features/instituciones/components/`, `app/(dashboard)/instituciones/page.tsx`

| Scenario | GIVEN | WHEN | THEN |
|----------|-------|------|------|
| Happy: baseline | all files created | `tsc --noEmit` | no errors |
| Happy: schema shared | inline removed, import added | validation runs | same behavior |
| Happy: type safe | page query | result type matches | no type cast |
| Edge: no perm | user lacks `instituciones.manage` | page renders | button absent |

---

## 5. Remove duplicated Zod schema

(Sub-deliverable of #4 — covered in "Schema dedup" above.)

---

## 6. Gate instituciones HeaderActions

(Sub-deliverable of #4 — covered in "Gate" above.)

---

## 7. Fix tilde in matrícula error messages

**FR**: All Spanish error strings in matrícula action files MUST use correct orthography:
- `"invalido"` → `"inválido"` (9 occurrences across 4 files)
- `"Institucion"` → `"Institución"` (1 occurrence)
- `"Ano"` → `"Año"` (2 occurrences)

**NFR**: None — string-only changes, no logic impact.

**AC**: grep for `"invalido"`, `"Institucion"`, `"Ano"` returns 0 matches in matrícula actions.

**Files**: `features/matriculas/actions/create-matricula.ts`, `update-matricula.ts`, `withdraw-matricula.ts`, `get-matricula-impact.ts`

| Scenario | GIVEN | WHEN | THEN |
|----------|-------|------|------|
| Happy: error shown | ID validation fails | error returned | "inválido" with tilde |
| Happy: institution error | institution invalid | error returned | "Institución" with tilde |
| Happy: year error | school year not found | error returned | "Año" with tilde |

---

## 8. Add get-row-actions.ts to instituciones

(Sub-deliverable of #4 — covered in the baseline components table above.)
