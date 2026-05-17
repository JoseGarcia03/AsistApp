# AsistApp — Contexto del proyecto

Web app para gestión de asistencia en un colegio nocturno colombiano. Multi-tenant (preparado para varias instituciones, aunque hoy se usa para una sola).

---

## Stack

- **Next.js 16** (App Router, Turbopack).
- **TypeScript** estricto.
- **React 19**.
- **Prisma** con **MongoDB**.
- **Better Auth** para autenticación (email + password). Sin OAuth por ahora.
- **Tailwind CSS** con variables CSS custom (`--color-*`, `--spacing-*`, etc. — ver `globals.css`).
- **Zod** para validación.
- **React Hook Form** para formularios.
- **Radix UI** primitives (`@radix-ui/react-dialog`, etc.).
- **lucide-react** para iconos.
- **Sonner** para toasts (vía helper `feedback`).
- **pnpm** como package manager.

> **Importante**: Next.js 16 cambió `middleware.ts` por `proxy.ts`. El archivo de protección de rutas vive en `proxy.ts` (raíz del repo) y la función se llama `proxy`. No usar `middleware.ts`.

---

## Estructura del proyecto

```
app/
  (auth)/                   # Rutas públicas (login, registro)
  (dashboard)/              # Rutas protegidas
    layout.tsx              # Valida sesión y renderiza SidebarShell
    dashboard/page.tsx
    usuarios/page.tsx
    instituciones/page.tsx
    grupos/page.tsx
    grupos/[id]/page.tsx    # Panel de matrículas por grupo
    materias/page.tsx
    matriculas/page.tsx
  api/auth/[...all]/        # Handler de Better Auth
  page.tsx                  # Redirige a /dashboard o /login según sesión

components/
  ui/                       # UI primitiva agnóstica del dominio (FormDialog, Pagination, etc.)
  forms/                    # Inputs de formulario (Field, FilterSelect, InputField)
  layout/                   # Layout específico de AsistApp (Sidebar, SidebarShell, etc.)

features/                   # Código organizado por dominio
  auth/login/
  usuarios/
  instituciones/
  grupos/
  materias/
    components/             # UI específica de la feature (incluye get-row-actions.ts)
    actions/                # Server actions (create, update, etc.)
    types.ts                # Tipos del dominio

lib/
  auth/                     # Better Auth (server.ts y client.ts)
  db/prisma.ts              # Cliente de Prisma
  permissions/index.ts      # Mapa de permisos + canEditUser
  helpers/                  # Helpers reusables entre features
  schemas/                  # Schemas Zod
  hooks/                    # React hooks compartidos (use-dialog-param)
  constants/                # Constantes (navegación, filtros, etc.)

hooks/                      # Hook adicional a nivel root (use-debounce) — desvío temporal de convención
  use-debounce.ts
  __tests__/use-debounce.test.ts

prisma/
  schema.prisma
  seed.ts

proxy.ts                    # Protección de rutas (Next.js 16)
```

> El snapshot completo de archivos vive en `estructura.txt`. AGENTS.md tiene la versión detallada con todos los archivos.

### Reglas de estructura

- **`lib/` no importa de `features/`**. Es unidireccional: `features/` puede importar de `lib/`, pero no al revés.
- **Cada feature** tiene `actions/` (server actions) + `components/` (UI) + opcionalmente `types.ts`.
- **Tipos de dominio** viven en `features/X/types.ts`, NO en `lib/helpers/types.ts`.
- **Helpers en `lib/helpers/`** son siempre genéricos (no conocen entidades de dominio).

---

## Roles y permisos

Enum `Role` en Prisma: `SUPER_ADMIN | ADMIN | COORDINADOR | PROFESOR | ESTUDIANTE`.

- **SUPER_ADMIN**: dueño de la plataforma. `institutionId = null`. Ve y edita todo.
- **ADMIN**: dueño de una institución (rector). Ve y edita todo dentro de su institución.
- **COORDINADOR**: gestiona profesores, alumnos, asistencias dentro de su institución.
- **PROFESOR**: registra asistencias del día actual.
- **ESTUDIANTE**: aún no implementado en flujos de UI.

### Sistema de permisos

Vive en `lib/permissions/index.ts`. Tiene:

- **`PERMISSIONS`**: mapa central de `"recurso.accion" → [roles permitidos]`.
- **`can(role, permission)`**: helper principal.
- **`canAny` / `canAll`**: para combinar permisos.
- **`canEditUser(actor, target)`**: regla específica de edición de usuarios (considera rol + institución).

**Convención**: nuevos permisos siempre se agregan al `PERMISSIONS` central, nunca hardcoded.

---

## Helpers de servidor disponibles

Reusar siempre antes de duplicar.

### `lib/helpers/require-session.ts`

```ts
const actor = await getActor(); // ActorContext | null
if (!actor) return { success: false, error: "No autenticado" };

// O en estilo throw:
const actor = await requireActor(); // ActorContext, throws UnauthenticatedError
```

`ActorContext` = `{ id, role, institutionId }`.

### `lib/helpers/resolve-institution-id.ts`

Resuelve `institutionId` con la regla "SUPER_ADMIN elige, otros son forzados a su institución":

```ts
// Al CREAR:
const resolved = resolveInstitutionIdForCreate({
  actor,
  requested: data.institutionId,
  allowSuperAdminGlobal: true, // true si el recurso permite institutionId=null (otro SUPER_ADMIN, otra Institución)
});
if (!resolved.ok)
  return {
    success: false,
    error: resolved.error,
    fieldErrors: resolved.fieldErrors,
  };
const finalInstitutionId = resolved.institutionId;

// Al EDITAR:
const finalInstitutionId = resolveInstitutionIdForUpdate({
  actor,
  requested: parsed.data.institutionId,
  current: target.institutionId,
});
```

### `lib/helpers/audit-log.ts`

```ts
await auditLog({
  userId: actor.id,
  institutionId: finalInstitutionId,
  action: "CREATE" | "UPDATE" | "DELETE",
  model: "User", // string con nombre del modelo Prisma
  recordId: created.id,
  before: snapshot, // opcional, para UPDATE y DELETE
  after: created, // opcional, para CREATE y UPDATE
});
```

Características:

- Nunca lanza errores (si falla, loggea a consola y sigue).
- Sanitiza campos sensibles (`password`, `token`, etc.).
- Para `UPDATE`, calcula diff y solo guarda los campos que cambiaron.
- Si el diff está vacío, no inserta nada.

### `lib/helpers/scope.ts`

`institutionScope(actor, optionalInstitutionFilter)` para WHERE de queries Prisma. Reglas:

- SUPER_ADMIN ve todo (o filtra por institución específica).
- Resto ve solo su institución.

---

## Patrón de server action estándar

```ts
"use server";

import { getActor } from "@/lib/helpers/require-session";
import { resolveInstitutionIdForCreate } from "@/lib/helpers/resolve-institution-id";
import { auditLog } from "@/lib/helpers/audit-log";
import { can } from "@/lib/permissions";
// ...

export async function createXAction(input: XCreateInput): Promise<Result> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "x.create")) {
    return { success: false, error: "Sin permiso" };
  }

  // 3. Validar input (Zod)
  const parsed = xCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  // 4. Resolver institutionId
  const resolved = resolveInstitutionIdForCreate({
    actor,
    requested: parsed.data.institutionId,
    allowSuperAdminGlobal: false,
  });
  if (!resolved.ok) return { success: false, error: resolved.error };

  // 5. Crear
  const created = await prisma.x.create({
    data: { ...parsed.data, institutionId: resolved.institutionId },
  });

  // 6. Audit log
  await auditLog({
    userId: actor.id,
    institutionId: resolved.institutionId,
    action: "CREATE",
    model: "X",
    recordId: created.id,
    after: created,
  });

  revalidatePath("/x");
  return { success: true };
}
```

---

## Decisiones importantes ya tomadas

### Multi-tenant

- Las **instituciones** son el límite del multi-tenant.
- Todos los recursos relevantes tienen `institutionId`.
- `@@unique([institutionId, email])` en `User` para permitir mismo email en distintas instituciones.
- SUPER_ADMIN tiene `institutionId: null` y puede atravesar instituciones.

### Better Auth

- Config en `lib/auth/server.ts`.
- Campos custom agregados: `lastname`, `document`, `role`, `institutionId`, `lastLoginAt`, `deletedAt`.
- Hoy `role.defaultValue = "PROFESOR"` en `lib/auth/server.ts`; si cambia, revisar flujos de creación y documentación.
- Hook `after` en `/sign-in/email` actualiza `lastLoginAt` en cada login exitoso.
- `cookiePrefix: "asistapp"`. Importante para `getSessionCookie` en `proxy.ts`.

### Protección de rutas (proxy.ts)

- Solo lee la cookie (no toca BD).
- Sin sesión + ruta protegida → `/login`.
- Con sesión + ruta pública (`/login`, `/forgot-password`, `/reset-password`) → `/dashboard`.
- La validación real de sesión sigue ocurriendo en `getActor()` dentro de cada page/action (defensa en profundidad).

### Audit log

- Activo en `createUsuarioAction` y `updateUsuarioAction`. Replicar el patrón en cada server action futura.
- Schema permite `institutionId: null` y `userId: null` para casos futuros.

### Creación de usuarios

- Password temporal generada en backend (`lib/helpers/generate-password.ts`).
- Se muestra UNA SOLA VEZ al admin al crear, luego no se recupera.
- Better Auth crea User + Account atómicamente vía `signUpEmail`.

---

## Convenciones

- **Idioma**: UI en español (Colombia). Variables y código en inglés. Comentarios en español si ayudan.
- **Imports**: usar alias `@/` siempre. Evitar relativos largos (`../../..`).
- **Tipos**: preferir `interface` para props de componentes, `type` para uniones / shapes derivados.
- **Server actions**: archivo dedicado en `features/X/actions/Y-X.ts`. Marcado con `"use server"`.
- **Schemas Zod**: en `lib/schemas/`. Exportar tanto schema como tipo inferido (`UsuarioCreateInput`).
- **Hooks compartidos**: preferir `lib/hooks/`; `hooks/` a nivel root es un desvío temporal (`use-debounce`).
- **No usar `bcrypt`**. Better Auth maneja el hashing internamente.
- **Form dialogs**: usar `useDialogParam("nuevo" | "editar")` para que la URL sea fuente de verdad. Reset del state al abrir, no al cerrar (más robusto).

---

## Cosas que NO hacer (aprendido a las malas)

- ❌ **No usar `middleware.ts`**, está deprecado. Usar `proxy.ts` en Next.js 16.
- ❌ **No castear `null` a `Prisma.InputJsonValue`** en campos Json — usar `Prisma.JsonNull` o saltarse el insert.
- ❌ **No confiar en `data.institutionId` del cliente** sin pasar por `resolveInstitutionId*`. Defensa contra ataques de cross-tenant.
- ❌ **No validar permisos solo en frontend.** El backend siempre debe replicar el check (`canEditUser`, `can`, etc.).
- ❌ **No olvidar validar el rol asignado en updates.** Sin esto, un ADMIN puede subir a alguien a ADMIN saltándose `usuarios.create_admin`.
- ❌ **No usar `prisma.$transaction` con Mongo** salvo casos muy específicos — el soporte es limitado.
- ❌ **No actualizar el state del dialog en `onClose`.** Hacerlo en `useEffect` cuando el dialog se abre, así no importa cómo se cerró.
- ❌ **No filtrar por `deletedAt: null` en el pre-check de unicidad.** Las queries de listado SÍ filtran; los pre-checks NO. El constraint de BD aplica a todos los registros (ver AGENTS.md sección 7.1).
- ❌ **No incluir nivel/grado en el `code` de una materia.** El grado vive en `Group`, no en `Subject`. La materia es solo "Matemáticas", no "Matemáticas 10".
- ❌ **No crear un Año escolar con `active: true` por defecto.** La activación es siempre explícita en el toggle — si no, podrías desactivar el año vigente sin que el usuario lo confirme.
- ❌ **No eliminar un Año escolar que tenga assignments o enrollments asociados** (aunque no estén activos). El año escolar es la unidad de archivo histórico; eliminarlo huerfanaría las matrículas pasadas.

---

## Estado actual del proyecto

### Módulos cerrados

- **Dashboard**: KPIs operativos (asistencia, matrículas, asignaciones activas) + shortcuts de acceso rápido por rol.
- **Usuarios**: vista, crear, editar, permisos, audit log, protección de rutas.
- **Instituciones**: registro público con `REGISTRATION_CODE`, listado para SUPER_ADMIN, creación/edición/toggle interna.
- **Grupos**: CRUD completo + toggle + soft delete con bloqueo por dependencias.
- **Materias**: CRUD completo + toggle + soft delete con bloqueo por asignaciones activas.
- **Años escolares**: CRUD completo + toggle con auto-reemplazo del año activo + soft delete bloqueado si tiene assignments o enrollments asociados.
- **Asignaciones**: listado, creación, edición, toggle y eliminación con validaciones de año/grupo/materia/profesor en scope tenant.
- **Alumnos**: vista y acciones de gestión (CRUD + toggle + soft delete) dentro del dashboard.
- **Matrículas**: vista global (`/matriculas`), panel por grupo (`/grupos/[id]`), acciones crear/transferir/retirar.
- **Asistencias**: toma de asistencia por fecha y asignación, edición, calendario de navegación, panel de sesión, bulk mark present.
- **Reportes**: hub con 4 reportes tabulares (Asistencia, Matrículas, Asignaciones/Suplencias, Auditoría) con filtros, KPIs, paginación y export CSV.

### Infraestructura

- Reorganización de carpetas completa.
- Helpers extraídos: `getActor`, `resolveInstitutionId{ForCreate,ForUpdate}`, `auditLog`, `canEditUser`, `can`, `slugify`, `feedback`.
- Proxy de protección de rutas activo.
- Hook de `lastLoginAt` activo.
- Sidebar responsive con drawer en mobile.
- 12 tests unitarios activos (Vitest).

### Próximo módulo sugerido

**Configuración**: existe el ítem de navegación `configuracion.view` pero está deshabilitado en el sidebar (tooltip "Próximamente"). Necesita página de ajustes de institución, branding (logo upload), y preferencias de usuario.

**Dashboard Enhancements**: hoy `/dashboard` muestra KPIs operativos y shortcuts por rol. Se podría enriquecer con gráficos de tendencia, feed de actividad reciente, y alertas (años escolares próximos a cerrar, suplencias pendientes).

### Deuda técnica menor (no bloquea nada)

- Opciones de rol dinámicas en form de edición de usuarios (caso SUPER_ADMIN editando SUPER_ADMIN). Hoy el select de rol no ofrece `SUPER_ADMIN` como opción.
- Coherencia entre `expiresIn` (30 días) y `maxAge` (8 horas / 5 min) de cookie en Better Auth (`lib/auth/server.ts`).
- Errores TS conocidos en `*-create-form.tsx` y `*-edit-form.tsx` de **grupos, materias y años escolares** por incompatibilidad Zod v4 `z.preprocess` + RHF `zodResolver`. No bloquean runtime.
- Consolidar `hooks/use-debounce.ts` bajo `lib/hooks/` para respetar la convención de estructura.

---

## Cómo trabajamos

- Pasos pequeños con verificación entre cada uno.
- Pegame archivos antes de codear si la respuesta depende de cómo los tenés.
- Decisiones con trade-offs explícitos (opción A vs B vs C con razones).
- Si me equivoco o asumo algo, decímelo y rehacemos.
- Comito frecuente. Un módulo grande = varios commits chicos.

Resumen: feature de Instituciones
Objetivo: registro autogestionado de colegios con su primer ADMIN, sin intervención del SUPER_ADMIN. Lista de instituciones en panel solo para SUPER_ADMIN.

Decisión clave
Flujo de registro público en /registro con código secreto (REGISTRATION_CODE en variable de entorno) para evitar registros no deseados. La creación de institución y admin se hace en una sola acción. El SUPER_ADMIN solo lista, no crea.

Archivos creados
Ruta Propósito
lib/helpers/slugify.ts Helper atómico para generar slugs desde nombres (elimina acentos, espacios → guiones, minúsculas).
lib/schemas/institution-form-schema.ts Schema Zod para registro de institución + admin + código de registro. Slug opcional (vacío → se autogenera).
features/instituciones/types.ts InstitutionRow tipado con Prisma.InstitutionGetPayload que incluye el ADMIN más reciente y conteo de usuarios.
features/instituciones/actions/register-institution.ts Server action pública (sin sesión). Crea institución + admin vía Better Auth + audit logs. Valida REGISTRATION_CODE contra variable de entorno.
features/instituciones/components/institucion-register-form.tsx Formulario client con react-hook-form + zodResolver, usando InputField, feedback (Sonner) y useTransition. Dos <fieldset>: datos de institución y datos del admin.
app/(auth)/registro/page.tsx Página pública con tarjeta centrada tipo login, responsive (max-w-2xl). Fase de formulario y fase de éxito (con enlace a /login).
Archivos modificados
Ruta Cambio
lib/constants/navigation.ts Agregado ítem "Instituciones" en bottomItems con ícono Building2 y permiso instituciones.view (visible solo para SUPER_ADMIN).
Funcionamiento
SUPER_ADMIN comparte URL /registro y código secreto a la institución autorizada.

El rector completa el form (institución + sus datos + contraseña propia + código).

Se crea la institución con active: true y el usuario con rol ADMIN asociado.

Recibe pantalla de éxito con enlace para iniciar sesión.

No se inicia sesión automáticamente (no interfiere con sesiones existentes).

Sin código válido → rechazado.

Pendiente (no hecho en esta iteración)
Página de lista /dashboard/instituciones (tabla + cards, filtros, paginación).

Edición de instituciones.

Sidebar: el ítem ya existe pero la ruta /instituciones aún no tiene página.

Notas técnicas
userId en auditLog siempre debe ser string (nada de null/undefined). En el registro se usa el id del admin recién creado como actor.

slug en schema usa .optional() + .refine() condicionales (!val || ...) para aceptar vacío sin error de tipos con react-hook-form.

Los mensajes de error/sonner usan feedback de Sonner, consistente con el proyecto.

Formulario responsive con InputField (componente existente), sin estilos inventados.

---

Resumen: feature de Materias
Objetivo: gestión CRUD de materias (Subject) con soft delete, toggle activo/inactivo, y código mnemónico opcional único por institución. Patrón idéntico al de Grupos.

Decisiones clave
- Una materia es solo el concepto: "Matemáticas", "Física", "Lengua Castellana". El nivel/grado NO va acá, vive en Group ("Grado 10A").
- `code` es opcional, mnemónico corto: 2-6 letras+guiones, normalizado a mayúsculas. Ejemplos válidos: MAT, FIS, LEN-A, BIO. No incluye nivel.
- `code` es único por institución cuando se provee (validación manual en la action; Mongo+Prisma no soporta unique parciales nativos).
- Desactivar = saca del catálogo. NO toca dependencias. Cuando se implementen Assignments: no se podrá crear/reasignar a una materia inactiva, pero las existentes siguen vivas.
- Eliminar = soft delete. Bloqueado si hay asignaciones activas.

Cambio de schema
- Agregado `deletedAt: DateTime?` al modelo `Subject` (antes solo tenía `active`). Migración aplicada con `pnpm prisma db push`.

Archivos creados
| Ruta | Propósito |
|---|---|
| `lib/schemas/materia-form-schema.ts` | Schemas Zod create + update, con `optionalCode` que normaliza a mayúsculas. |
| `features/materias/types.ts` | `MateriaConRelaciones` con `institution` y `_count.assignments`. |
| `features/materias/actions/create-materia.ts` | Crear con validación de unicidad de name y code. |
| `features/materias/actions/update-materia.ts` | Editar con validación de unicidad de name y code si cambian. |
| `features/materias/actions/toggle-materia-active.ts` | Activar/desactivar. |
| `features/materias/actions/get-materia-impact.ts` | Cuenta asignaciones activas para confirmar toggle/delete. |
| `features/materias/actions/delete-materia.ts` | Soft delete bloqueado si hay asignaciones activas. |
| `features/materias/components/*` | 15 componentes (dialogs, forms, table, cards, filters, empty, skeletons, row-menu, get-row-actions). |
| `app/(dashboard)/materias/page.tsx` | Server Component con filtros + listado + dialogs montados. |
| `app/(dashboard)/materias/loading.tsx` | Skeleton de página. |

Decisión adicional aplicada en esta sesión (afecta a Grupos también)
- El pre-check de unicidad de nombre/código NO debe filtrar por `deletedAt: null`. El constraint de BD aplica a todos los registros, así que si filtraba, una colisión con un registro soft-deleted producía un error técnico de Mongo en lugar de un mensaje claro.
- Corrección aplicada en: `create-materia`, `update-materia`, `create-grupo`, `update-grupo`. Los mensajes ahora distinguen "Ya existe X eliminado con ese nombre" vs "Ya existe X con ese nombre".

Filtros de la página
`search` (busca en `name` y `code`, insensible a mayúsculas), `estado` (active/inactive/all), `institucion` (solo SUPER_ADMIN). Layout visual idéntico al de usuarios (apilado en mobile, fila en desktop).

Notas técnicas
- Mismos errores conocidos de Zod v4 + RHF que en grupos. Documentado.
- `notion-input uppercase` en el input de `code` para que se vea en mayúsculas mientras se tipea (la normalización real ocurre en Zod).
- Sidebar ya tenía el ítem "Materias" desde antes.

---

Resumen: feature de Años escolares
Objetivo: gestión CRUD de años escolares (SchoolYear) con la regla "un solo activo por institución a la vez". El año es la unidad de archivo histórico que ata matrículas y asignaciones.

Decisiones clave
- Nombre libre 2-30 caracteres ("2026", "2025-2026", "Ciclo I 2025"). Único por institución.
- `startDate` y `endDate` obligatorias, `end > start`. Sin solapamiento con otros años NO soft-deleted de la misma institución.
- Se crea siempre con `active: false`. La activación es explícita.
- Toggle a activo desactiva automáticamente el año activo previo (si existe), con confirmación clara en el dialog ("Esto desactivará 2025 y activará 2026") y toast con el reemplazo.
- Estado "0 años activos" permitido como transición entre ciclos.
- Soft delete con `deletedAt`. Pre-check de unicidad de `name` NO filtra por deletedAt.
- Delete bloqueado si hay CUALQUIER assignment o enrollment asociado (no solo activos). Justificación: el año es archivo histórico.

Archivos creados
- `lib/schemas/anio-form-schema.ts` — `anioCreateSchema` + `anioUpdateSchema`, fechas con `z.preprocess` (aceptan `Date` o string `"YYYY-MM-DD"`), refine `end > start`.
- `features/anios/types.ts` — `AnioConRelaciones` con institución y `_count` de assignments + enrollments.
- `features/anios/actions/` — `create-anio`, `update-anio`, `toggle-anio-active`, `get-anio-impact`, `delete-anio`.
- `features/anios/components/` — 16 archivos siguiendo el patrón de materias (forms, dialogs, table, cards, filters, empty, skeletons, row-menu, get-row-actions).
- `app/(dashboard)/anos-escolares/page.tsx` y `loading.tsx`.

Cambios en archivos existentes
- `lib/permissions/index.ts` — agregados `anios.view/create/edit/delete`.
- `lib/constants/navigation.ts` — ítem "Años escolares" entre Materias y Asignaciones con ícono `CalendarRange`.

Particularidad del toggle
- MongoDB no soporta `$transaction` cómodamente, así que el reemplazo del año activo se hace en dos updates secuenciales con audit logs separados. Riesgo aceptado: mínima ventana de inconsistencia en uso administrativo de baja concurrencia.

Filtros y orden
- Filtros: `search` por `name`, `estado` (active/inactive/**all como default**), `institucion` (solo SUPER_ADMIN).
- Default `"all"` (no `"active"` como en otros módulos): el activo es uno solo y los inactivos son históricos valiosos.
- Orden: `[{ startDate: "desc" }, { name: "desc" }]` — más reciente primero.

Notas técnicas
- Mismos errores conocidos de Zod v4 `z.preprocess` + RHF `zodResolver` que en grupos y materias. No bloquean runtime.
- El form usa `<input type="date">` que envía strings `"YYYY-MM-DD"`; el schema los coerciona a `Date` antes de la action.
- Fechas en UI con `Intl.DateTimeFormat("es-CO", ...)` para formato consistente.
