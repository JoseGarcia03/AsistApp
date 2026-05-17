# Exploration: Reportes

## Current State

- **Dashboard**: `app/(dashboard)/dashboard/page.tsx` es un placeholder vacío (`<div>Dashboard</div>`). No muestra KPIs ni estadísticas.
- **Ruta `/reportes`**: existe en el sidebar (`lib/constants/navigation.ts`, ícono `BarChart2`, permiso `reportes.view`) pero no hay página ni directorio en `app/(dashboard)/`. Visitarla produce 404.
- **Permisos**: ya definidos en `lib/permissions/index.ts`:
  - `reportes.view`: SUPER_ADMIN, ADMIN, COORDINADOR, PROFESOR
  - `reportes.export`: SUPER_ADMIN, ADMIN, COORDINADOR
- **AuditLog**: modelo `AuditLog` existe en Prisma schema con `action`, `model`, `recordId`, `changes`, `userId`, `institutionId`. Se escribe desde server actions via `lib/helpers/audit-log.ts`, pero no hay UI de consulta.
- **Librerías de gráficos**: ninguna instalada. `package.json` no incluye Recharts, Chart.js, Tremor, ni similar.
- **Patrones existentes**: filtros en query params (`useDialogParam` para dialogs, filtros directos en `searchParams` para listados como en `matriculas/page.tsx`).
- **Arquitectura**: `features/<dominio>/actions/` + `components/`. `lib/` no importa de `features/`. Server actions usan el patrón de 8 pasos (`"use server"` → sesión → permiso → Zod → resolve institutionId → Prisma → auditLog → revalidatePath).
- **Multi-tenant**: scope obligatorio via `institutionScope(...)`. SUPER_ADMIN ve todo; otros roles forzados a su `institutionId`.

## Affected Areas

- `app/(dashboard)/reportes/page.tsx` — hub de reportes (nuevo)
- `app/(dashboard)/reportes/asistencia/page.tsx` — reporte de asistencia (nuevo)
- `app/(dashboard)/reportes/matriculas/page.tsx` — reporte de matrículas (nuevo)
- `app/(dashboard)/reportes/asignaciones/page.tsx` — reporte de asignaciones/suplencias (nuevo)
- `app/(dashboard)/reportes/auditoria/page.tsx` — reporte de auditoría (nuevo)
- `features/reportes/actions/` — server actions de agregación y listado (nuevo)
- `features/reportes/components/` — tablas, filtros, cards de KPIs, export buttons (nuevo)
- `lib/permissions/index.ts` — posiblemente agregar permisos granular por reporte (evaluar en spec)
- `lib/helpers/audit-log.ts` — posiblemente agregar helpers de query para auditoría
- `app/(dashboard)/dashboard/page.tsx` — eventualmente reemplazar placeholder con KPIs (fuera de MVP reportes, pero acoplado conceptualmente)

## Catálogo de Reportes Definido

| Reporte | Roles | Descripción | Alcance |
|---------|-------|-------------|---------|
| Dashboard KPIs | SUPER_ADMIN, ADMIN, COORDINADOR | Cards con métricas clave: total matriculas activas, total asistencias hoy, asignaciones activas, suplencias vigentes, etc. | Institución (o todo para SUPER_ADMIN) |
| Asistencia | ADMIN, COORDINADOR: toda la institución; PROFESOR: solo sus asignaciones/grupos como director; SUPER_ADMIN: todo | Tabla de asistencia por estudiante/asignación/fecha. Filtros por grupo, materia, fecha, estado. Agregaciones (presentes, ausentes, retardos, justificados). | Según rol |
| Matrículas y Movimientos | ADMIN, COORDINADOR, SUPER_ADMIN | Tabla de matrículas con filtros por año escolar, grupo, estado. KPIs: activas, retiradas, transferidas, promovidas. | Institución / todo |
| Asignaciones y Suplencias | ADMIN, COORDINADOR, SUPER_ADMIN | Listado de asignaciones activas. Destacar suplencias vigentes (`isSubstitute=true`, `substituteFrom/To` en rango). KPIs: asignaciones totales, suplencias activas. | Institución / todo |
| Auditoría | ADMIN, SUPER_ADMIN | Tabla de `AuditLog` con filtros por usuario, modelo, acción, rango de fechas. Solo lectura. | Institución / todo |

## UI Direction

- **Hub `/reportes`**: página de entrada con cards o lista de reportes disponibles según rol. Cada card navega a sub-ruta.
- **Sub-rutas**: `/reportes/asistencia`, `/reportes/matriculas`, `/reportes/asignaciones`, `/reportes/auditoria`.
- **MVP sin gráficos**: tablas de datos + cards de KPIs en la parte superior. No instalar librerías de charts en esta fase.
- **Filtros en query params**: igual que `matriculas/page.tsx` — `searchParams` se leen en server component, se pasan a filtros cliente que actualizan la URL.
- **Export**: botón condicional (`reportes.export`) que genere CSV/JSON en server action y dispare download. No PDF en MVP.
- **Paginación**: reutilizar `components/ui/pagination.tsx` donde aplique (especialmente auditoría).

## Approaches

### 1. MVP Tabular + KPI Cards (sin gráficos)

- **Descripción**: solo tablas Prisma-aggregated + cards de conteos en la parte superior de cada reporte. Sin librerías externas.
- **Pros**: rápido de implementar, cero dependencias nuevas, se alinea con el stack actual (Tailwind + shadcn/ui), reviewable en PRs pequeños.
- **Cons**: menos "visual" para usuarios no técnicos; no hay tendencias ni comparativas gráficas.
- **Effort**: Medium

### 2. MVP + Librería de Gráficos (Recharts o similar)

- **Descripción**: instalar Recharts (oChart.js/Tremor) y agregar gráficos de barras/líneas en Dashboard y reportes de asistencia.
- **Pros**: mejor percepción de valor, útil para tendencias de asistencia mensual.
- **Cons**: overhead de bundle, decisiones de diseño adicionales, posible incompatibilidad con React 19 (verificar), aumenta tamaño del PR.
- **Effort**: High

### 3. Hub como redirect a reporte por defecto según rol

- **Descripción**: `/reportes` no muestra hub sino redirige al reporte más relevante para el rol (ej: PROFESOR → asistencia, ADMIN → dashboard KPIs).
- **Pros**: menos clicks para el usuario principal.
- **Cons**: pierde descubrimiento de otros reportes; no escalable si agregamos más.
- **Effort**: Low

## Recommendation

**Opción 1 (MVP Tabular + KPI Cards)** como base. Es lo suficientemente útil para operar la institución y se puede construir con las herramientas existentes. Los gráficos se dejan para una fase posterior explícita (post-MVP) donde se evalúe Recharts vs Tremor vs raw SVG con React 19.

El Hub debe ser una página real con cards, no redirect — mejora descubrimiento y es consistente con la navegación existente del sidebar.

## Risks

- **Riesgo de permiso por reporte**: hoy solo existen `reportes.view` y `reportes.export`. Si el catálogo crece, puede necesitarse granularidad (ej: `reportes.auditoria.view` solo ADMIN/SUPER_ADMIN). Decidir en fase `spec`.
- **Riesgo de query costoso en auditoría**: `AuditLog` no tiene `deletedAt` ni paginación por índice compuesto óptimo. En instituciones grandes, listar audit logs sin filtro de fecha puede ser lento. Mitigación: forzar rango de fechas máximo (ej: 30 días) por defecto.
- **Riesgo de agregaciones en MongoDB**: Prisma + MongoDB tiene soporte limitado para `groupBy` y agregaciones complejas. Las consultas de reporte deben mantenerse en operaciones que Prisma Mongo soporta (como `count`, `groupBy` simple, `findMany` con `include`). Evitar raw aggregations salvo necesidad extrema.
- **Riesgo de scope tenant en reportes de asistencia para PROFESOR**: un PROFESOR debe ver solo sus asignaciones (como teacher) y los grupos donde es director. Esto requiere lógica de filtro dual en server actions, más compleja que el scope estándar.
- **Riesgo de N+1 en reportes con joins**: reportes que cruzan `Attendance → Assignment → Group → Student` pueden generar múltiples queries. Mitigación: usar `include` estratégico o `findMany` con relaciones, y paginar.
- **Riesgo de tamaño de PR**: con 5 reportes + hub + actions + componentes, el cambio fácilmente supera 400 líneas. Se debe planificar como chained PRs (ej: PR 1 = hub + dashboard KPIs; PR 2 = asistencia; PR 3 = matrículas + asignaciones + auditoría).

## Data Sources (Prisma Models)

| Reporte | Modelos Principales | Agregaciones Clave |
|---------|---------------------|-------------------|
| Dashboard KPIs | `Enrollment`, `Attendance`, `Assignment`, `SchoolYear` | `count()`, `groupBy` por estado |
| Asistencia | `Attendance`, `Assignment`, `Group`, `Subject`, `User` | `groupBy` por `present`, filtros por fecha |
| Matrículas | `Enrollment`, `SchoolYear`, `Group`, `User` | `count()` por `status`, filtros por año/grupo |
| Asignaciones | `Assignment`, `Group`, `Subject`, `User` | `count()`, filtro `isSubstitute` + rango de fechas |
| Auditoría | `AuditLog`, `User`, `Institution` | `findMany` con `orderBy: { createdAt: "desc" }`, paginación |

## Ready for Proposal

**Yes**. El dominio está claro, los permisos existen, el schema soporta los datos necesarios, y la arquitectura del proyecto tiene patrones establecidos para replicar. Se recomienda avanzar a `sdd-propose` con entrega en chained PRs debido al tamaño estimado (>400 líneas).
