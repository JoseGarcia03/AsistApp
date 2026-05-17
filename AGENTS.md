# AGENTS.md - AsistApp (alta senal, bajo ruido)

Este archivo resume solo lo que un agente suele adivinar mal en este repo.

## 1) Comandos reales (pnpm)

- Desarrollo: `pnpm dev`
- Build produccion: `pnpm build`
- Lint: `pnpm lint`
- Tests unitarios: `pnpm test`
- Tests en watch: `pnpm test:watch`
- Typecheck (no hay script dedicado): `pnpm exec tsc --noEmit`

Orden recomendado para cambios normales: `pnpm lint` -> `pnpm exec tsc --noEmit` -> `pnpm test`.

## 2) Estado real de testing (hoy)

- Vitest existe (`vitest.config.ts`) y busca `**/__tests__/**/*.test.{ts,tsx}`.
- **12 tests unitarios** existen hoy:
  - `features/asistencia/__tests__/` — 6 tests (schemas, validation, UI components)
  - `features/reportes/__tests__/` — 5 tests (schemas, permissions, export-csv, date-validation, role-access)
  - `hooks/__tests__/` — 1 test (`use-debounce.test.ts`)
- Playwright esta configurado (`playwright.config.ts`) para `./e2e` y carga `.env.test`.
- Actualmente no existe carpeta `e2e/`; no asumas E2E activos sin crearlos.

## 3) Entrypoints y limites de arquitectura

- App principal: Next.js App Router en `app/`.
- Auth API: `app/api/auth/[...all]/route.ts` (Better Auth handler).
- Proteccion de rutas: `proxy.ts` en raiz (Next.js 16). No usar `middleware.ts`.
- Matriculas: vista global en `app/(dashboard)/matriculas/page.tsx` y panel por grupo en `app/(dashboard)/grupos/[id]/page.tsx`.
- Desde `grupos`, la accion de fila "Ver matriculas" navega al panel por grupo (`/grupos/[id]`).
- Dashboard: `/dashboard` muestra KPIs operativos (asistencia, matriculas, asignaciones activas) y shortcuts de acceso rapido por rol.
- Configuracion: `/configuracion` no tiene pagina implementada; el item de navegacion esta deshabilitado en el sidebar (tooltip "Próximamente").
- Capa de dominio: `features/<dominio>/actions` + `features/<dominio>/components`.
- Shared/core: `lib/` (auth, db, permisos, helpers, schemas, hooks, constants).
- Hook adicional fuera de `lib/`: `hooks/use-debounce.ts` (desvio temporal de convencion).

Regla estricta: `lib/` no importa de `features/`.

## 4) Multi-tenant y permisos (no romper)

- Límite tenant: `Institution`.
- `SUPER_ADMIN` tiene `institutionId = null`; otros roles operan en su institucion.
- Nunca confiar en `institutionId` del cliente.
- Siempre resolver tenant con:
  - `resolveInstitutionIdForCreate(...)`
  - `resolveInstitutionIdForUpdate(...)`
- Scope de consultas: usar `institutionScope(...)`.
- Permisos siempre en backend y centralizados en `lib/permissions/index.ts` (`PERMISSIONS`, `can`, `canAny`, `canAll`).

## 5) Patron obligatorio en server actions

En `features/*/actions/*.ts`:

1. `"use server"`
2. Sesion (`getActor()` o `requireActor()`)
3. Permiso (`can(...)`)
4. Validacion Zod
5. Resolver `institutionId` con helper
6. Operacion Prisma
7. `auditLog(...)`
8. `revalidatePath(...)`

Si falla validacion, devolver `fieldErrors` de Zod; no lanzar errores genericos al cliente.

## 6) Gotchas verificados

- Soft delete + unicidad: en pre-checks de unicidad NO filtres por `deletedAt: null`.
  - El `@@unique` aplica tambien a registros soft-deleted; si filtras, terminas en error tecnico de BD.
- Zod v4 + RHF: para ObjectId opcional que puede llegar como `""`, usar `z.preprocess` (no confiar en `.optional().or(z.literal(""))`).
- Dialogs con URL como fuente de verdad: usar `useDialogParam(...)`; resetear estado al abrir (`useEffect`), no al cerrar.
- Toasts: usar helper `feedback` (`lib/helpers/feedback-toast.ts`) en lugar de integrar Sonner directo por cada feature.

## 7) Auth y sesiones (Better Auth)

- Config servidor: `lib/auth/server.ts`.
- Cookie prefix: `asistapp` (debe coincidir con `getSessionCookie` en `proxy.ts`).
- `app/(dashboard)/layout.tsx` vuelve a validar sesion en servidor; `proxy.ts` solo hace gate por cookie.
- `lastLoginAt` se actualiza en hook `after` del sign-in email.

Nota importante: hoy el modelo de auth define `role.defaultValue = "PROFESOR"` en `lib/auth/server.ts`; no documentar lo contrario.

## 8) Datos y Prisma (Mongo)

- ORM: Prisma con datasource MongoDB (`prisma/schema.prisma`).
- Evitar `prisma.$transaction` salvo necesidad muy justificada (soporte/semantica limitada en Mongo).
- Cliente Prisma compartido: `lib/db/prisma.ts`.
- Seeds disponibles:
  - `prisma/seed.ts` (crea SUPER_ADMIN via Better Auth)
  - `prisma/seed-test.ts` (bootstrap para testing)

## 9) Convenciones que si cambian resultado

- UI en espanol (Colombia); codigo/identificadores en ingles.
- Imports con alias `@/` (evitar relativos largos).
- Tipos de dominio en `features/<dominio>/types.ts` (no en `lib/`).
- Reusar componentes base existentes (`components/ui`, `components/forms`, `components/layout`) antes de crear variantes nuevas.

## 10) Antes de cerrar una tarea

- Ejecutar (minimo): `pnpm lint` y `pnpm exec tsc --noEmit`.
- Si tocaste logica testeable, correr tambien `pnpm test`.
- Si tocaste auth/tenant/permisos, revisar explicitamente `proxy.ts`, `lib/helpers/require-session.ts`, `lib/helpers/resolve-institution-id.ts` y `lib/permissions/index.ts`.
