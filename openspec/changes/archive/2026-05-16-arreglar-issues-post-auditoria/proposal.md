# Proposal: Arreglar issues post-auditoría

## Intent

Corregir los 8 issues encontrados en la auditoría comparativa de features CRUD contra la línea base de `usuarios`. Son bugs de consistencia, filtros faltantes, skeletos ausentes, y tipeo — no nueva funcionalidad.

## Scope

### In Scope

1. **Usuarios — filter**: añadir `deletedAt: null` al WHERE de la page query (hoy muestra soft-deleted)
2. **Usuarios — gate**: condicionar `<UsuariosHeaderActions />` con `can(userRole, "usuarios.create")`
3. **Form skeletons faltantes**: crear `asignacion-form-skeleton.tsx` y `matricula-form-skeleton.tsx`
4. **Refactor instituciones**: crear ~8 archivos faltantes (form-skeleton, cards-skeleton, table-skeleton, toggle-dialog, delete-dialog, toggle-action, delete-action, impact-action, get-row-actions); reemplazar type cast en page; eliminar schema inline en update-institution
5. **Schema duplicado**: reemplazar `institutionUpdateSchema` inline en `update-institution.ts` con import del schema compartido
6. **Instituciones — gate**: condicionar `<InstitucionesHeaderActions />` con `can(userRole, "instituciones.manage")`
7. **Tildes en matrículas**: corregir "invalido" → "inválido", "Institucion" → "Institución", "Ano" → "Año" en `create-matricula.ts`, `update-matricula.ts`, `withdraw-matricula.ts`, `get-matricula-impact.ts`
8. **get-row-actions**: crear para instituciones y refactorizar `institucion-row-menu.tsx`

### Out of Scope

- Cambios en permisos, lógica de negocio, o comportamiento de features
- Refactor de otros features no listados
- Migraciones de esquema
- Tests nuevos o existentes

## Capabilities

### New Capabilities

None — change is purely corrective/refactor, no new spec-level behavior.

### Modified Capabilities

None — no existing capability changes its requirements.

## Approach

8 issues → 8 tareas independientes, aplicar en orden de prioridad (🔴 → 🟡).

Cada tarea toca archivos localizados sin cambiar lógica de negocio. Los skeletos replican el patrón existente de `usuario-form-skeleton.tsx`. El refactor de instituciones crea archivos que siguen el patrón exacto de `usuarios` (la línea base auditada). Los tildes se corrigen con búsqueda regex simple `/(?:invalido|Institucion|Ano|inactivo|eliminado|matriculado)/g`.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `app/(dashboard)/usuarios/page.tsx` | Edit | Añadir `deletedAt: null` + gate HeaderActions |
| `app/(dashboard)/instituciones/page.tsx` | Edit | Gate HeaderActions + fix type cast |
| `features/asignaciones/components/` | New | `asignacion-form-skeleton.tsx` |
| `features/matriculas/components/` | New | `matricula-form-skeleton.tsx` |
| `features/matriculas/actions/*.ts` | Edit | 4 files: corregir tildes |
| `features/instituciones/actions/update-institution.ts` | Edit | Reemplazar schema inline por shared |
| `features/instituciones/actions/` | New | 3 actions: toggle, delete, impact |
| `features/instituciones/components/` | New | 6 files: skeletons, dialogs, get-row-actions |
| `features/instituciones/components/institucion-row-menu.tsx` | Edit | Usar get-row-actions |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Romper query de usuarios por olvidar `deletedAt: null` en count y findMany | Low | Aplicar en ambos queries simultáneamente |
| Type cast en instituciones page no coincidir tras refactor | Low | Actualizar el tipo `InstitutionRow` en types.ts |
| Tilde fixes causar conflictos git si otro branch tocó los mismos strings | Low | Scope acotado, cambios localizados |

## Rollback Plan

Por ser cambios puramente aditivos (nuevos archivos) y edits localizados sin migraciones, revertir es tan simple como:

1. Remover archivos creados (`features/*/components/*-skeleton.tsx`, etc.)
2. Revertir edits individuales por archivo con `git checkout -- <file>`

Cada tarea es independiente — se puede rollbackear por separado sin afectar las demás.

## Dependencies

Ninguna. Todos los cambios son sobre archivos existentes o añaden archivos nuevos que no rompen imports existentes.

## Success Criteria

- [ ] Usuarios page no muestra usuarios soft-deleted
- [ ] Botón "Nuevo usuario" solo visible si `can(userRole, "usuarios.create")`
- [ ] Asignaciones y matrículas tienen form-skeleton y carga sin errores
- [ ] Instituciones tiene todos los archivos del baseline (skeletons, dialogs, actions, get-row-actions)
- [ ] `update-institution.ts` importa schema de `lib/schemas/institution-form-schema`
- [ ] Botón "Registrar institución" solo visible si `can(userRole, "instituciones.manage")`
- [ ] Error messages de matrículas usan "inválido" con tilde
- [ ] Instituciones row menu usa `get-row-actions.ts`
