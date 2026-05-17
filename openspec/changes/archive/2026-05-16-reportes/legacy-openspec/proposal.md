# Proposal: Reportes

## Intent

El dashboard actual es un placeholder vacío (`<div>Dashboard</div>`) y la ruta `/reportes` del sidebar produce 404. Los permisos `reportes.view` y `reportes.export` ya están definidos pero sin implementación. Las instituciones necesitan visibilidad operativa sobre matrículas, asistencia, asignaciones y auditoría para tomar decisiones informadas.

## Scope

### In Scope
- Hub de reportes en `/reportes` con cards por reporte, filtradas por rol
- 4 sub-rutas: `/reportes/asistencia`, `/reportes/matriculas`, `/reportes/asignaciones`, `/reportes/auditoria`
- Server actions de agregación en `features/reportes/actions/`
- Tablas de datos + KPI cards (sin gráficos) como UI principal
- Export CSV/JSON condicional (`reportes.export`)
- Filtros via `searchParams` (patrón existente)
- Paginación en auditoría

### Out of Scope
- Gráficos (Recharts, Tremor, etc.) — fase post-MVP
- Export PDF
- Dashboard KPIs en `app/(dashboard)/dashboard/page.tsx` — cambio separado
- Permisos granulares por reporte (ej: `reportes.auditoria.view`) — evaluar en spec

## Capabilities

### New Capabilities
- `report-hub`: Página de entrada `/reportes` con catálogo de reportes disponibles según rol
- `report-attendance`: Reporte tabular de asistencia con filtros, agregaciones y export
- `report-enrollment`: Reporte tabular de matrículas y movimientos con KPIs por estado
- `report-assignment`: Reporte de asignaciones y suplencias vigentes
- `report-audit`: Tabla de auditoría con filtros y paginación (solo ADMIN/SUPER_ADMIN)

### Modified Capabilities
- None

## Approach

**MVP Tabular + KPI Cards** (sin gráficos). Cada sub-ruta es un server component que:
1. Lee `searchParams` para filtros
2. Llama server action de agregación (con scope tenant y permisos)
3. Renderiza KPI cards + tabla paginada

Server actions siguen el patrón de 8 pasos: `"use server"` → sesión → permiso → Zod → `resolveInstitutionId` → Prisma → `auditLog` → `revalidatePath`.

Profesor scope en asistencia: lógica dual (teacher assignments + directed groups).

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `app/(dashboard)/reportes/page.tsx` | New | Hub con cards de reportes |
| `app/(dashboard)/reportes/asistencia/page.tsx` | New | Reporte de asistencia |
| `app/(dashboard)/reportes/matriculas/page.tsx` | New | Reporte de matrículas |
| `app/(dashboard)/reportes/asignaciones/page.tsx` | New | Reporte de asignaciones |
| `app/(dashboard)/reportes/auditoria/page.tsx` | New | Reporte de auditoría |
| `features/reportes/actions/` | New | Server actions de agregación y export |
| `features/reportes/components/` | New | Tablas, filtros, KPI cards, export buttons |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Agregaciones complejas en Prisma+Mongo | Medium | Mantener queries simples (`count`, `groupBy`, `findMany`); evitar raw aggregations |
| Query lento en auditoría sin filtro de fecha | High | Forzar rango máximo de 30 días por defecto; paginación obligatoria |
| Scope dual de asistencia para PROFESOR | Medium | Lógica explícita en server action; testear con datos de prueba |
| PR >400 líneas | High | Chained PRs: PR1 hub+KPIs, PR2 asistencia, PR3 matrículas+asignaciones+auditoría |
| N+1 en joins cruzados | Medium | Usar `include` estratégico; paginar resultados |

## Rollback Plan

Revertir el commit del PR correspondiente. Los cambios son aditivos (nuevas rutas, nuevos archivos en `features/reportes/`) sin modificar lógica existente. No hay migraciones de schema ni cambios en permisos actuales.

## Dependencies

- Permisos existentes `reportes.view` y `reportes.export` en `lib/permissions/index.ts`
- Modelos Prisma: `Enrollment`, `Attendance`, `Assignment`, `AuditLog`, `SchoolYear`
- Helpers existentes: `getActor()`, `can()`, `institutionScope()`, `auditLog()`

## Success Criteria

- [ ] `/reportes` muestra cards de reportes disponibles según rol del usuario
- [ ] Cada sub-ruta renderiza tabla + KPIs con datos reales de la institución
- [ ] Filtros actualizan `searchParams` y refresco de datos sin recarga completa
- [ ] Export CSV funciona para usuarios con `reportes.export`
- [ ] PROFESOR ve solo sus datos en asistencia; ADMIN/COORDINADOR ven toda la institución
- [ ] Auditoría paginada con rango de fechas obligatorio
- [ ] `pnpm lint` y `pnpm exec tsc --noEmit` sin errores
