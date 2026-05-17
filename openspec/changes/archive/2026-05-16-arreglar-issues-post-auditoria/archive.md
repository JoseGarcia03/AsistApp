# Archive: arreglar-issues-post-auditoria

**Archived**: 2026-05-16
**Status**: PASS (with warnings)

## Executive Summary

The change "arreglar-issues-post-auditoria" (operacion-espejo) fixed 8 issues found in a comparative CRUD audit against the `usuarios` baseline across all features. All are consistency bugs, missing skeletons, permission gates, or typos — no behavior or capability changes.

Implementation was delivered via 3 chained PRs (oe-quick-fixes, oe-skeletons, oe-actions) using feature-branch-chain strategy. Verification confirmed all 12 spec scenarios compliant via source inspection.

## Artifacts

| Artifact | Location |
|----------|----------|
| Proposal | `proposal.md` |
| Spec | `specs/spec.md` |
| Tasks | `tasks.md` |
| Archive Report | `archive.md` (this file) |

## Specs Synced

| Domain | Action | Details |
|--------|--------|---------|
| cross-cutting | Created | `openspec/specs/cross-cutting/arreglar-issues-post-auditoria.md` — full spec copied (no pre-existing main spec) |

## Deliverables Completed

1. **Soft-delete filter**: Added `deletedAt: null` to usuarios page query (both count and findMany)
2. **Permission gate**: UsuariosHeaderActions gated with `can(userRole, "usuarios.create")`
3. **Form skeletons**: Created `asignacion-form-skeleton.tsx` and `matricula-form-skeleton.tsx`
4. **Instituciones refactor**: Created 9 files matching usuarios baseline (skeletons, dialogs, actions, get-row-actions)
5. **Schema dedup**: Replaced inline `institutionUpdateSchema` in update-institution.ts with shared lib import
6. **Tilde fixes**: Corrected "invalido" → "inválido", "Institucion" → "Institución", "Ano" → "Año" in 4 matrícula action files
7. **Type fix**: Fixed InstitutionRow type to include deletedAt
8. **Row actions**: Created `get-row-actions.ts` for instituciones, refactored row menu

## Files Created (9)

- `features/asignaciones/components/asignacion-form-skeleton.tsx`
- `features/matriculas/components/matricula-form-skeleton.tsx`
- `features/instituciones/components/institucion-form-skeleton.tsx`
- `features/instituciones/components/instituciones-cards-skeleton.tsx`
- `features/instituciones/components/instituciones-table-skeleton.tsx`
- `features/instituciones/components/institucion-toggle-dialog.tsx`
- `features/instituciones/components/institucion-delete-dialog.tsx`
- `features/instituciones/components/get-row-actions.ts`
- `features/instituciones/components/institucion-row-menu.tsx`

## Files Modified (7)

- `app/(dashboard)/usuarios/page.tsx`
- `features/matriculas/actions/create-matricula.ts`
- `features/matriculas/actions/update-matricula.ts`
- `features/matriculas/actions/withdraw-matricula.ts`
- `features/matriculas/actions/get-matricula-impact.ts`
- `features/instituciones/actions/update-institution.ts`
- `app/(dashboard)/instituciones/loading.tsx`
- `app/(dashboard)/instituciones/page.tsx`
- `features/instituciones/types.ts`

## Chained PRs

| PR | Branch | Lines | Description |
|----|--------|-------|-------------|
| #1 | oe-quick-fixes | +108 | Filter, gates, form skeletons, tilde fixes |
| #2 | oe-skeletons | +41 net | Instituciones skeletons + schema dedup |
| #3 | oe-actions | ~+500 | Instituciones actions, dialogs, wiring |

**Strategy**: feature-branch-chain

## Verification Summary

- **Spec Scenarios**: 12/12 compliant (source inspection)
- **Implementation Tasks**: 11/11 complete
- **TypeScript**: Pre-existing errors only (features/anios, grupos, materias)
- **Lint**: Pre-existing errors only (project-wide patterns)
- **Tests**: No test files exist (project-wide condition)

## Recommendations

1. Add test infrastructure — vitest is configured but no test files exist (project-wide)
2. Consider adding `deletedAt: null` filter to instituciones page query for baseline consistency
3. Address pre-existing TS errors in features/anios, grupos, materias (not regressions from this change)

---

## SDD Cycle Complete

The change has been fully: proposed → spec'd → designed → implemented → verified → archived.
