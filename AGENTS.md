# AsistApp — Guía para agentes de código

> Lee este archivo completo antes de escribir cualquier línea de código.
> Ignorar estas convenciones genera bugs de seguridad, errores de tipos y deuda técnica.

---

## 1. Stack exacto

| Capa            | Tecnología                              | Versión |
| --------------- | --------------------------------------- | ------- |
| Framework       | Next.js (App Router, Turbopack)         | 16.2.6  |
| Lenguaje        | TypeScript estricto                     | ^5      |
| UI              | React                                   | 19.2.4  |
| ORM             | Prisma + MongoDB                        | ~6.19.3 |
| Auth            | Better Auth (email + password)          | ^1.6.10 |
| Estilos         | Tailwind CSS v4 + variables CSS custom  | ^4      |
| Validación      | Zod                                     | ^4.4.3  |
| Formularios     | React Hook Form + @hookform/resolvers   | ^7 / ^5 |
| Primitivos UI   | Radix UI (Dialog, DropdownMenu, Select) | varios  |
| Iconos          | lucide-react                            | ^1.14.0 |
| Toasts          | Sonner (vía helper `feedback`)          | ^2.0.7  |
| Package manager | pnpm                                    | —       |

---

## 2. Estructura del proyecto

> Regla práctica para agentes: no inventar imports ni rutas. Verificar el repo real antes de asumir que un archivo existe.

### 2.1 Snapshot actual del repo

> Snapshot generado con `git ls-files`. La fuente de verdad siempre es `estructura.txt` en la raíz.

```txt
.gitignore
.vscode/settings.json
AGENTS.md
CLAUDE.md
README.md
app/(auth)/login/page.tsx
app/(auth)/registro/page.tsx
app/(dashboard)/anos-escolares/loading.tsx
app/(dashboard)/anos-escolares/page.tsx
app/(dashboard)/dashboard/page.tsx
app/(dashboard)/grupos/loading.tsx
app/(dashboard)/grupos/page.tsx
app/(dashboard)/instituciones/loading.tsx
app/(dashboard)/instituciones/page.tsx
app/(dashboard)/layout.tsx
app/(dashboard)/materias/loading.tsx
app/(dashboard)/materias/page.tsx
app/(dashboard)/usuarios/loading.tsx
app/(dashboard)/usuarios/page.tsx
app/api/auth/[...all]/route.ts
app/favicon.ico
app/globals.css
app/layout.tsx
app/page.tsx
components/forms/field.tsx
components/forms/filter-select.tsx
components/forms/input-field.tsx
components/layout/logout-button.tsx
components/layout/nav-items.tsx
components/layout/page-header.tsx
components/layout/sidebar-shell.tsx
components/layout/sidebar.tsx
components/layout/user-section.tsx
components/ui/empty-state.tsx
components/ui/form-dialog.tsx
components/ui/pagination.tsx
components/ui/role-badge.tsx
components/ui/row-actions.tsx
components/ui/skeleton.tsx
components/ui/status-badge.tsx
eslint.config.mjs
estructura.txt
features/anios/actions/create-anio.ts
features/anios/actions/delete-anio.ts
features/anios/actions/get-anio-impact.ts
features/anios/actions/toggle-anio-active.ts
features/anios/actions/update-anio.ts
features/anios/components/anio-create-dialog.tsx
features/anios/components/anio-create-form.tsx
features/anios/components/anio-delete-dialog.tsx
features/anios/components/anio-edit-dialog.tsx
features/anios/components/anio-edit-form.tsx
features/anios/components/anio-form-skeleton.tsx
features/anios/components/anio-row-menu.tsx
features/anios/components/anio-toggle-dialog.tsx
features/anios/components/anios-cards-skeleton.tsx
features/anios/components/anios-cards.tsx
features/anios/components/anios-empty.tsx
features/anios/components/anios-filters.tsx
features/anios/components/anios-header-actions.tsx
features/anios/components/anios-table-skeleton.tsx
features/anios/components/anios-table.tsx
features/anios/components/get-row-actions.ts
features/anios/types.ts
features/auth/login/login-container.tsx
features/auth/login/login-footer.tsx
features/auth/login/login-form.tsx
features/auth/login/login-header.tsx
features/auth/login/login-logo.tsx
features/grupos/actions/create-grupo.ts
features/grupos/actions/delete-grupo.ts
features/grupos/actions/get-grupo-impact.ts
features/grupos/actions/toggle-grupo-active.ts
features/grupos/actions/update-grupo.ts
features/grupos/components/get-row-actions.ts
features/grupos/components/grupo-create-dialog.tsx
features/grupos/components/grupo-create-form.tsx
features/grupos/components/grupo-delete-dialog.tsx
features/grupos/components/grupo-edit-dialog.tsx
features/grupos/components/grupo-edit-form.tsx
features/grupos/components/grupo-form-skeleton.tsx
features/grupos/components/grupo-row-menu.tsx
features/grupos/components/grupo-toggle-dialog.tsx
features/grupos/components/grupos-cards-skeleton.tsx
features/grupos/components/grupos-cards.tsx
features/grupos/components/grupos-empty.tsx
features/grupos/components/grupos-filters.tsx
features/grupos/components/grupos-header-actions.tsx
features/grupos/components/grupos-table-skeleton.tsx
features/grupos/components/grupos-table.tsx
features/grupos/types.ts
features/instituciones/actions/create-institution.ts
features/instituciones/actions/register-institution.ts
features/instituciones/actions/update-institution.ts
features/instituciones/components/institucion-create-dialog.tsx
features/instituciones/components/institucion-create-form.tsx
features/instituciones/components/institucion-edit-dialog.tsx
features/instituciones/components/institucion-edit-form.tsx
features/instituciones/components/institucion-register-form.tsx
features/instituciones/components/institucion-row-menu.tsx
features/instituciones/components/instituciones-cards.tsx
features/instituciones/components/instituciones-empty.tsx
features/instituciones/components/instituciones-filters.tsx
features/instituciones/components/instituciones-header-actions.tsx
features/instituciones/components/instituciones-table.tsx
features/instituciones/types.ts
features/materias/actions/create-materia.ts
features/materias/actions/delete-materia.ts
features/materias/actions/get-materia-impact.ts
features/materias/actions/toggle-materia-active.ts
features/materias/actions/update-materia.ts
features/materias/components/get-row-actions.ts
features/materias/components/materia-create-dialog.tsx
features/materias/components/materia-create-form.tsx
features/materias/components/materia-delete-dialog.tsx
features/materias/components/materia-edit-dialog.tsx
features/materias/components/materia-edit-form.tsx
features/materias/components/materia-form-skeleton.tsx
features/materias/components/materia-row-menu.tsx
features/materias/components/materia-toggle-dialog.tsx
features/materias/components/materias-cards-skeleton.tsx
features/materias/components/materias-cards.tsx
features/materias/components/materias-empty.tsx
features/materias/components/materias-filters.tsx
features/materias/components/materias-header-actions.tsx
features/materias/components/materias-table-skeleton.tsx
features/materias/components/materias-table.tsx
features/materias/types.ts
features/usuarios/actions/create-usuario.ts
features/usuarios/actions/get-user-impact.ts
features/usuarios/actions/toggle-user-active.ts
features/usuarios/actions/update-usuario.ts
features/usuarios/components/get-row-actions.ts
features/usuarios/components/usuario-create-dialog.tsx
features/usuarios/components/usuario-create-form.tsx
features/usuarios/components/usuario-edit-dialog.tsx
features/usuarios/components/usuario-edit-form.tsx
features/usuarios/components/usuario-form-skeleton.tsx
features/usuarios/components/usuario-row-menu.tsx
features/usuarios/components/usuario-toggle-dialog.tsx
features/usuarios/components/usuarios-cards-skeleton.tsx
features/usuarios/components/usuarios-cards.tsx
features/usuarios/components/usuarios-empty.tsx
features/usuarios/components/usuarios-filters.tsx
features/usuarios/components/usuarios-header-actions.tsx
features/usuarios/components/usuarios-table-skeleton.tsx
features/usuarios/components/usuarios-table.tsx
features/usuarios/types.ts
lib/auth/client.ts
lib/auth/server.ts
lib/constants/navigation.ts
lib/constants/search-filters.ts
lib/db/prisma.ts
lib/helpers/audit-log.ts
lib/helpers/feedback-toast.ts
lib/helpers/generate-password.ts
lib/helpers/require-session.ts
lib/helpers/resolve-institution-id.ts
lib/helpers/scope.ts
lib/helpers/slugify.ts
lib/hooks/use-dialog-param.ts
lib/permissions/index.ts
lib/schemas/auth.schema.ts
lib/schemas/grupo-form-schema.ts
lib/schemas/institution-form-schema.ts
lib/schemas/materia-form-schema.ts
lib/schemas/usuario-form-schema.ts
next.config.ts
package.json
playwright.config.ts
pnpm-lock.yaml
pnpm-workspace.yaml
postcss.config.mjs
prisma.config.ts
prisma/schema.prisma
prisma/seed-test.ts
prisma/seed.ts
proxy.ts
public/file.svg
public/globe.svg
public/next.svg
public/vercel.svg
public/window.svg
tsconfig.json
vitest.config.ts
vitest.setup.ts
```

### 2.2 Estructura organizada por dominio

```txt
app/
  (auth)/
    login/page.tsx
    registro/page.tsx
  (dashboard)/
    layout.tsx
    dashboard/page.tsx
    grupos/
      loading.tsx
      page.tsx
    instituciones/
      loading.tsx
      page.tsx
    materias/
      loading.tsx
      page.tsx
    usuarios/
      loading.tsx
      page.tsx
  api/auth/[...all]/route.ts
  globals.css
  layout.tsx
  page.tsx

components/
  forms/
    field.tsx
    filter-select.tsx      ← actualizado: truncate en Select.Value
    input-field.tsx
  layout/
    logout-button.tsx
    nav-items.tsx
    page-header.tsx
    sidebar-shell.tsx
    sidebar.tsx
    user-section.tsx
  ui/
    empty-state.tsx
    form-dialog.tsx
    pagination.tsx
    role-badge.tsx
    row-actions.tsx
    skeleton.tsx
    status-badge.tsx

features/
  auth/login/...
  grupos/
    actions/
      create-grupo.ts
      delete-grupo.ts
      get-grupo-impact.ts
      toggle-grupo-active.ts
      update-grupo.ts
    components/
      get-row-actions.ts
      grupo-create-dialog.tsx
      grupo-create-form.tsx
      grupo-delete-dialog.tsx
      grupo-edit-dialog.tsx
      grupo-edit-form.tsx
      grupo-form-skeleton.tsx
      grupo-row-menu.tsx
      grupo-toggle-dialog.tsx
      grupos-cards-skeleton.tsx
      grupos-cards.tsx
      grupos-empty.tsx
      grupos-filters.tsx
      grupos-header-actions.tsx
      grupos-table-skeleton.tsx
      grupos-table.tsx
    types.ts
  instituciones/
    actions/
      create-institution.ts
      register-institution.ts
      update-institution.ts
    components/...
    types.ts
  materias/
    actions/
      create-materia.ts
      delete-materia.ts
      get-materia-impact.ts
      toggle-materia-active.ts
      update-materia.ts
    components/
      get-row-actions.ts
      materia-create-dialog.tsx
      materia-create-form.tsx
      materia-delete-dialog.tsx
      materia-edit-dialog.tsx
      materia-edit-form.tsx
      materia-form-skeleton.tsx
      materia-row-menu.tsx
      materia-toggle-dialog.tsx
      materias-cards-skeleton.tsx
      materias-cards.tsx
      materias-empty.tsx
      materias-filters.tsx
      materias-header-actions.tsx
      materias-table-skeleton.tsx
      materias-table.tsx
    types.ts
  usuarios/
    actions/
      create-usuario.ts
      get-user-impact.ts
      toggle-user-active.ts
      update-usuario.ts
    components/...
    types.ts

lib/
  auth/client.ts, server.ts
  constants/navigation.ts, search-filters.ts
  db/prisma.ts
  helpers/
    audit-log.ts
    feedback-toast.ts
    generate-password.ts
    require-session.ts
    resolve-institution-id.ts
    scope.ts
    slugify.ts
  hooks/use-dialog-param.ts
  permissions/index.ts
  schemas/
    anio-form-schema.ts
    auth.schema.ts
    grupo-form-schema.ts
    institution-form-schema.ts
    materia-form-schema.ts
    usuario-form-schema.ts
  anios/
    actions/
      create-anio.ts
      delete-anio.ts
      get-anio-impact.ts
      toggle-anio-active.ts
      update-anio.ts
    components/
      anio-create-dialog.tsx
      anio-create-form.tsx
      anio-delete-dialog.tsx
      anio-edit-dialog.tsx
      anio-edit-form.tsx
      anio-form-skeleton.tsx
      anio-row-menu.tsx
      anio-toggle-dialog.tsx
      anios-cards-skeleton.tsx
      anios-cards.tsx
      anios-empty.tsx
      anios-filters.tsx
      anios-header-actions.tsx
      anios-table-skeleton.tsx
      anios-table.tsx
      get-row-actions.ts
    types.ts

prisma/schema.prisma, seed.ts, seed-test.ts
proxy.ts
playwright.config.ts
vitest.config.ts / vitest.setup.ts
```

### 2.3 Reglas de estructura no negociables

- `lib/` **nunca** importa de `features/`. Flujo unidireccional: `features/` → `lib/`.
- Tipos de dominio viven en `features/X/types.ts`, no en `lib/`.
- Helpers en `lib/helpers/` son genéricos; no conocen entidades de dominio.
- Server actions: archivo dedicado `features/X/actions/verb-X.ts`, siempre con `"use server"`.
- Schemas Zod: en `lib/schemas/X-form-schema.ts`. Exportar schema + tipo inferido.
- Componentes UI genéricos viven en `components/ui/`; lógica de negocio vive en `features/X/`.
- Componentes reutilizables de formulario viven en `components/forms/`.
- Layout global/dashboard vive en `components/layout/`.
- Las rutas de `app/` deben delegar lógica pesada a `features/` y `lib/`.

---

## 3. Modelos de datos (Prisma + MongoDB)

### Modelos principales

```txt
Institution   id, name, slug(unique), email?, phone?, logo?, active, createdAt, updatedAt, deletedAt?
User          id, institutionId?, name, lastname, email, document, role, active, lastLoginAt?, createdAt, updatedAt, deletedAt?
SchoolYear    id, institutionId, name, startDate, endDate, active
Group         id, institutionId, name, description?, directorId?(User→PROFESOR), active, createdAt, updatedAt, deletedAt?
Subject       id, institutionId, name, code?, description?, active
Assignment    id, institutionId, schoolYearId, groupId, subjectId, teacherId, isSubstitute, active
Enrollment    id, institutionId, schoolYearId, studentId, groupId, status(EnrollmentStatus), closedAt?, closedBy?, observations?
Attendance    id, assignmentId, studentId, date, present(AttendanceStatus), observation?, editedAt?, editedBy?
AuditLog      id, institutionId?, userId?, action(AuditAction), model, recordId, changes(Json?), createdAt
```

### Enums

```ts
Role = SUPER_ADMIN | ADMIN | COORDINADOR | PROFESOR | ESTUDIANTE;
EnrollmentStatus = ACTIVE | PROMOTED | REPEATED | WITHDRAWN | TRANSFERRED | GRADUATED;
AttendanceStatus = PRESENT | ABSENT | LATE | JUSTIFIED | UNAUTHORIZED;
AuditAction = CREATE | UPDATE | DELETE;
```

### Constraints importantes

- `User`: `@@unique([institutionId, email])` y `@@unique([institutionId, document])`.
- `Group`: `@@unique([institutionId, name])` — aplica a TODOS los registros incluyendo soft-deleted.
- `SUPER_ADMIN` tiene `institutionId = null`.
- `Institution` no tiene `institutionId`; es la raíz del multi-tenant.
- `Group.institutionId` es **obligatorio** (no nullable). Un grupo siempre pertenece a una institución.
- `Attendance.date` siempre normalizado a medianoche UTC: `2025-05-08T00:00:00Z`.
- No usar `prisma.$transaction` con MongoDB por soporte limitado.
- Los datos históricos no se eliminan cuando un usuario o grupo se desactiva.

---

## 4. Multi-tenant

- **Límite principal:** `Institution`. Cada recurso relevante tiene `institutionId`.
- **SUPER_ADMIN:** `institutionId = null`, atraviesa instituciones.
- **Resto de roles:** solo ven/modifican su propia institución.
- **Defensa:** nunca confiar en `institutionId` del cliente. Siempre pasar por `resolveInstitutionId*`.
- **Listas globales:** solo `SUPER_ADMIN` puede ver información de múltiples instituciones.

---

## 5. Roles y permisos

### Jerarquía

| Rol         | Scope          | Puede hacer                                   |
| ----------- | -------------- | --------------------------------------------- |
| SUPER_ADMIN | Global         | Todo. `institutionId = null`                  |
| ADMIN       | Su institución | Todo dentro de la institución                 |
| COORDINADOR | Su institución | Gestión académica (grupos, asistencias, etc.) |
| PROFESOR    | Su institución | Registrar asistencias del día actual          |
| ESTUDIANTE  | Su institución | No implementado en UI aún                     |

### Sistema de permisos (`lib/permissions/index.ts`)

```ts
// Mapa central — agregar SIEMPRE aquí, nunca hardcoded
PERMISSIONS: Record<string, Role[]>;

can(role, permission);           // check simple
canAny(role, [...permissions]);  // al menos uno
canAll(role, [...permissions]);  // todos
canEditUser(actor, target);      // regla especial: considera rol + institución + active
```

### Permisos existentes

```ts
// Grupos
"grupos.view":   ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"grupos.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"grupos.edit":   ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"grupos.delete": ["SUPER_ADMIN", "ADMIN"]

// Usuarios
"usuarios.view", "usuarios.create", "usuarios.edit"
"usuarios.create_admin", "usuarios.create_coordinador", "usuarios.create_profesor"

// Instituciones
"instituciones.view", "instituciones.manage"   // solo SUPER_ADMIN

// Años escolares
"anios.view":   ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"anios.create": ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"anios.edit":   ["SUPER_ADMIN", "ADMIN", "COORDINADOR"]
"anios.delete": ["SUPER_ADMIN", "ADMIN"]

// Otros: asignaciones, alumnos, asistencia, reportes, configuracion, dashboard
```

Nuevos permisos siempre se agregan al mapa `PERMISSIONS`, nunca con checks inline.

---

## 6. Helpers de servidor — usar antes de duplicar

### `lib/helpers/require-session.ts`

```ts
const actor = await getActor(); // ActorContext | null
if (!actor) return { success: false, error: "No autenticado" };

// ActorContext = { id: string, role: Role, institutionId: string | null }
```

### `lib/helpers/resolve-institution-id.ts`

```ts
// Al CREAR
const resolved = resolveInstitutionIdForCreate({
  actor,
  requested: data.institutionId,
  allowSuperAdminGlobal: false, // false = SUPER_ADMIN debe elegir institución
});
if (!resolved.ok) return { success: false, error: resolved.error, fieldErrors: resolved.fieldErrors };
const finalInstitutionId = resolved.institutionId; // string | null

// Al EDITAR
const finalInstitutionId = resolveInstitutionIdForUpdate({
  actor,
  requested: parsed.data.institutionId,
  current: target.institutionId,
});
```

`allowSuperAdminGlobal: true` solo si el recurso puede tener `institutionId = null` (ej: otro SUPER_ADMIN).

### `lib/helpers/audit-log.ts`

```ts
await auditLog({
  userId: actor.id,           // siempre string — no null ni undefined
  institutionId: finalInstitutionId,
  action: "CREATE" | "UPDATE" | "DELETE",
  model: "Group",             // nombre exacto del modelo Prisma
  recordId: created.id,
  before: snapshot,           // opcional, para UPDATE y DELETE
  after: created,             // opcional, para CREATE y UPDATE
});
```

- Nunca lanza errores. Sanitiza campos sensibles. Calcula diff en UPDATE. No inserta si diff vacío.

### `lib/helpers/scope.ts`

```ts
institutionScope(actor, optionalInstitutionFilter?)
// SUPER_ADMIN ve todo o filtra por institución específica.
// Resto de roles solo ve su institución.
```

### `lib/helpers/slugify.ts`

```ts
slugify(name: string): string
// "Colegio Ñoño" → "colegio-nono"
// Función pura, sin dependencias externas.
```

---

## 7. Patrón estándar de server action

```ts
"use server";

export async function createXAction(input: XCreateInput): Promise<ActionResult> {
  // 1. Sesión
  const actor = await getActor();
  if (!actor) return { success: false, error: "No autenticado" };

  // 2. Permiso
  if (!can(actor.role, "x.create")) return { success: false, error: "Sin permiso" };

  // 3. Validar input (Zod)
  const parsed = xCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Datos inválidos",
      fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // 4. Resolver institutionId
  const resolved = resolveInstitutionIdForCreate({
    actor, requested: parsed.data.institutionId, allowSuperAdminGlobal: false,
  });
  if (!resolved.ok) return { success: false, error: resolved.error, fieldErrors: resolved.fieldErrors };

  // 5. Verificaciones de negocio (unicidad, dependencias, etc.)

  // 6. Lógica de base de datos
  try {
    const created = await prisma.x.create({
      data: { ...parsed.data, institutionId: resolved.institutionId },
    });

    // 7. Audit log
    await auditLog({ userId: actor.id, institutionId: resolved.institutionId,
      action: "CREATE", model: "X", recordId: created.id, after: created });

    revalidatePath("/x");
    return { success: true };
  } catch (error) {
    // Detectar constraint de unicidad de Prisma
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "Ya existe un registro con esos datos",
        fieldErrors: { name: ["Ya existe un registro con ese nombre"] } };
    }
    console.error("Error:", error);
    return { success: false, error: "No se pudo completar la operación." };
  }
}
```

### 7.1 Pre-check de unicidad y soft delete

**Regla crítica:** el pre-check de unicidad (paso 5) **NO debe filtrar por `deletedAt: null`**.

El constraint `@@unique([institutionId, name])` (o similares) en Prisma aplica a TODOS los registros, incluyendo los soft-deleted. Si el pre-check filtra por `deletedAt: null` y existe un registro tachado con el mismo nombre, el `findFirst` no lo encuentra, pasa al `create` y Mongo rechaza con P2002 — el usuario ve un error genérico.

Patrón correcto:

```ts
const existing = await prisma.subject.findFirst({
  where: {
    institutionId: finalInstitutionId,
    name: { equals: parsed.data.name, mode: "insensitive" },
    // ⚠️ NO incluir `deletedAt: null` acá
  },
  select: { id: true, deletedAt: true },
});

if (existing) {
  const msg = existing.deletedAt
    ? "Ya existe un registro eliminado con ese nombre en esta institución"
    : "Ya existe un registro con ese nombre en esta institución";
  return { success: false, error: msg, fieldErrors: { name: [msg] } };
}
```

**Distinto del filtro en queries de lectura:** las listas, selects y catálogos **sí** deben filtrar por `deletedAt: null` (solo querés mostrar/ofrecer lo activo). La regla aplica solo al pre-check de unicidad.

Implementado en: `create-materia`, `update-materia`, `create-grupo`, `update-grupo`.

---

## 8. Convenciones de código

- **Idioma:** UI en español Colombia. Variables y código en inglés. Comentarios en español solo si aportan.
- **Imports:** siempre alias `@/`. Nunca relativos largos (`../../..`).
- **Tipos:** `interface` para props de componentes, `type` para uniones/shapes derivados.
- **Toasts:** siempre vía helper `feedback`. No importar Sonner directamente en componentes.
- **Dialogs:** usar `useDialogParam("nuevo" | "editar" | "toggle" | "eliminar")`; la URL es fuente de verdad.
- **Reset de dialogs:** resetear state al abrir (en `useEffect([dialog.isOpen])`), no al cerrar.
- **Form dialogs:** usar `components/ui/form-dialog.tsx`.
- **Row actions:** usar `components/ui/row-actions.tsx`. Los actions del menú son discriminated unions con `key`.
- **No usar `bcrypt`:** Better Auth maneja el hashing.
- **Passwords temporales:** generadas en backend con `lib/helpers/generate-password.ts`. Mostrar una sola vez.

### Zod v4 — campos opcionales tipo ObjectId

**CRÍTICO:** En Zod v4, `.optional().or(z.literal(""))` puede no funcionar correctamente con `zodResolver` de react-hook-form. Usar siempre `z.preprocess` para campos opcionales que pueden llegar como string vacío desde el form:

```ts
// ✅ Correcto para Zod v4
const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z.string().regex(/^[a-f\d]{24}$/i, "ID inválido").optional(),
);

// ❌ Puede fallar silenciosamente en Zod v4 con react-hook-form
const bad = z.string().regex(...).optional().or(z.literal(""));
```

Esto es especialmente importante en formularios donde el campo no se renderiza para ciertos roles (ej: `institutionId` para non-SUPER_ADMIN). Si Zod falla silenciosamente en el cliente, el botón de submit no hace nada.

### FilterSelect — texto largo

`components/forms/filter-select.tsx` fue actualizado para manejar texto largo correctamente. El trigger tiene `overflow-hidden` y el valor está envuelto en `span.truncate`. No revertitr este cambio.

---

## 9. Auth (Better Auth)

- Config servidor: `lib/auth/server.ts`. Config cliente: `lib/auth/client.ts`.
- Campos custom en `User`: `lastname`, `document`, `role`, `institutionId`, `lastLoginAt`, `deletedAt`.
- No poner `defaultValue` en `role`; debe ser explícito al crear.
- Hook `after` en `/sign-in/email` actualiza `lastLoginAt`.
- `cookiePrefix: "asistapp"`; importante para `getSessionCookie` en `proxy.ts`.
- Sin OAuth por ahora. Un usuario con `active = false` no puede iniciar sesión.

---

## 10. Protección de rutas (`proxy.ts`)

- `proxy.ts` en la raíz, función llamada `proxy`. No usar `middleware.ts` en Next.js 16.
- Solo lee la cookie, no toca BD.
- Sin sesión + ruta protegida → `/login`.
- Con sesión + ruta pública → `/dashboard`.
- Validación real de sesión ocurre en `getActor()` dentro de cada page/action (defensa en profundidad).

---

## 11. Estado actual del proyecto

### Módulos cerrados ✅

#### Auth
- Login, protección de rutas, `lastLoginAt`, bloqueo de usuarios inactivos.

#### Usuarios
- Listado, creación, edición, activar/desactivar, permisos, audit log.

#### Instituciones
- Registro público `/registro` (con `REGISTRATION_CODE`).
- Creación interna desde panel SUPER_ADMIN.
- Lista, filtros, paginación, edición, menú de acciones por fila.

#### Grupos ✅
- Listado con filtros (nombre, estado, institución para SUPER_ADMIN), paginación.
- Creación, edición, activar/desactivar (con advertencia de dependencias), eliminar (bloqueado si hay dependencias activas).
- Tabla desktop + cards mobile.
- Skeletons de carga.
- Permisos: COORDINADOR puede crear/editar/toggle; solo ADMIN y SUPER_ADMIN pueden eliminar.

#### Materias ✅
- Listado con filtros (nombre/código, estado, institución para SUPER_ADMIN), paginación.
- Creación, edición, activar/desactivar (con advertencia de asignaciones activas), eliminar (bloqueado si hay asignaciones activas).
- Tabla desktop + cards mobile. Skeletons de carga.
- `code` opcional, mnemónico corto (2-6 letras + guiones, normalizado a mayúsculas), único por institución cuando se provee.
- Filtros con el mismo layout visual que usuarios (apilado en mobile, fila en desktop).
- Permisos: COORDINADOR puede crear/editar/toggle; solo ADMIN y SUPER_ADMIN pueden eliminar.

#### Años escolares ✅ (nueva sesión)
- Listado con filtros (nombre, estado, institución para SUPER_ADMIN), paginación.
- Creación (siempre inactivo por defecto), edición, activar/desactivar con auto-reemplazo del año activo previo, eliminar (bloqueado si tiene cualquier assignment o enrollment asociado).
- Tabla desktop + cards mobile. Skeletons de carga.
- Solo un año activo por institución a la vez. Al activar uno, el dialog confirma el reemplazo y la action desactiva el anterior automáticamente.
- Soft delete con `deletedAt`. Pre-check de unicidad de nombre NO filtra por deletedAt.
- Validación de solapamiento de fechas entre años NO soft-deleted de la misma institución.
- Permisos: COORDINADOR puede crear/editar/toggle; solo ADMIN y SUPER_ADMIN pueden eliminar.

### Infraestructura activa

- Helpers: `getActor`, `resolveInstitutionId*`, `auditLog`, `scope`, `slugify`, `can*`, `canEditUser`, `feedback`.
- Sidebar responsive con drawer en mobile. Ítem Grupos activo en sidebar.
- `proxy.ts` activo. Toasts con `feedback`. `row-actions.tsx` reutilizado en todos los módulos.
- Infraestructura de testing preparada: `playwright.config.ts`, `vitest.config.ts`, `vitest.setup.ts`.

---

## 12. Módulo Usuarios — estado y decisiones

- Crear, editar, listar, activar/desactivar con impacto visible.
- `getUserImpact` calcula asignaciones activas y grupos dirigidos antes del toggle.
- Un usuario desactivado no puede iniciar sesión. Sus datos históricos permanecen intactos.
- Las dependencias activas no se modifican automáticamente al desactivar.
- `TargetLike` requiere `active: boolean`.

---

## 13. Módulo Grupos — estado y decisiones

### Reglas de negocio

- Un grupo **siempre** pertenece a una institución. `institutionId` es obligatorio (no nullable en BD).
  - SUPER_ADMIN elige la institución en el form.
  - Otros roles: el servidor fuerza su propio `institutionId` vía `resolveInstitutionIdForCreate`.
- El director de curso es **opcional**. Si se asigna, debe ser un `PROFESOR` activo de la misma institución.
- El nombre es único por institución. El constraint `@@unique([institutionId, name])` aplica a todos los registros, incluyendo soft-deleted.
  - Consecuencia: si existe un grupo soft-deleted con el mismo nombre, no se puede crear uno nuevo con ese nombre.
  - El pre-check de unicidad en la action NO filtra por `deletedAt` (ver sección 7.1). Si hay colisión con soft-deleted, el mensaje de error lo aclara explícitamente.

### Toggle (activar/desactivar)

- Permitido para SUPER_ADMIN, ADMIN y COORDINADOR (`grupos.edit`).
- Antes de confirmar, el dialog muestra conteo de asignaciones activas y matrículas activas.
- Las dependencias **no se modifican automáticamente**. El coordinador debe reasignarlas manualmente.

### Eliminar

- Solo SUPER_ADMIN y ADMIN (`grupos.delete`).
- **Bloqueado si hay asignaciones activas o matrículas activas.** El dialog muestra el bloqueo con detalle.
- Si no hay dependencias activas: soft delete (`deletedAt = now()`).
- Registra audit log con `action: "DELETE"`.

### Tipo principal

```ts
// features/grupos/types.ts
type GrupoConRelaciones = Prisma.GroupGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    director: { select: { id: true; name: true; lastname: true } };
    _count: { select: { assignments: true; enrollments: true } };
  };
}>;
```

### Schema Zod

`lib/schemas/grupo-form-schema.ts` usa `z.preprocess` para `directorId` e `institutionId`:

```ts
const optionalObjectId = z.preprocess(
  (val) => (val === "" ? undefined : val),
  z.string().regex(/^[a-f\d]{24}$/i, "ID inválido").optional(),
);
```

### Filtros de la página

`search` (nombre), `estado` (active/inactive/all), `institucion` (solo SUPER_ADMIN).

---

## 14. Módulo Instituciones — estado y decisiones

- Registro público `/registro` protegido por `REGISTRATION_CODE` (env var).
- Al registrarse: crea institución + cuenta ADMIN. No inicia sesión automáticamente.
- Creación interna solo para SUPER_ADMIN (sin admin inicial).
- `slug` se autogenera desde `name` con `slugify` si viene vacío. Solo lectura después.
- Desactivación de instituciones **pendiente**: requiere análisis de impacto completo sobre usuarios, grupos, materias, asignaciones y matrículas.

---

## 15. Módulo Materias — estado y decisiones

### Reglas de negocio

- Una materia **siempre** pertenece a una institución. `institutionId` es obligatorio.
  - SUPER_ADMIN elige la institución en el form.
  - Otros roles: el servidor fuerza su propio `institutionId` vía `resolveInstitutionIdForCreate`.
- El nombre es único por institución. Constraint `@@unique([institutionId, name])`.
  - Las materias son conceptos: "Matemáticas", "Física", "Lengua Castellana". El nivel/grado vive en `Group`, no acá.
  - Por eso no hay "Matemáticas 10" como materia: existe "Matemáticas" y existe el grupo "Grado 10A".
- El **`code`** es opcional, mnemónico corto:
  - Solo letras (mayúsculas o minúsculas en input) y guiones, 2-6 caracteres.
  - Normalizado a mayúsculas en el schema Zod (`MAT`, `FIS`, `LEN`, `BIO`).
  - Único por institución **solo cuando se provee** (validado manualmente en la action; Mongo+Prisma no soporta unique parciales nativos).
  - No incluye nivel ni grado.
- Soft delete con `deletedAt` (campo agregado a `Subject` en esta iteración).
- Pre-check de unicidad de `name` y `code` NO filtra por `deletedAt` (ver sección 7.1).

### Toggle (activar/desactivar)

- Permitido para SUPER_ADMIN, ADMIN y COORDINADOR (`materias.edit`).
- Antes de confirmar, el dialog muestra conteo de asignaciones activas.
- Las dependencias **no se modifican automáticamente**. Coherente con la regla del proyecto: desactivar = saca del catálogo, no toca historial.
- Consecuencias al desactivar Matemáticas:
  - **Catálogo y selects**: desaparece.
  - **Assignments activos**: siguen funcionando (profesor sigue registrando asistencia).
  - **Asistencias históricas**: intactas.
  - Cuando se implementen Assignments: no se podrá crear nueva `Assignment` con esa materia ni reasignar **a** esa materia.

### Eliminar

- Solo SUPER_ADMIN y ADMIN (`materias.delete`).
- **Bloqueado si hay asignaciones activas.** El dialog muestra el bloqueo con detalle.
- Si no hay dependencias activas: soft delete (`deletedAt = now()`).
- Registra audit log con `action: "DELETE"`.

### Tipo principal

```ts
// features/materias/types.ts
type MateriaConRelaciones = Prisma.SubjectGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    _count: { select: { assignments: true } };
  };
}>;
```

### Schema Zod

`lib/schemas/materia-form-schema.ts` define un `optionalCode` que normaliza a mayúsculas:

```ts
const optionalCode = z.preprocess(
  (val) => {
    if (typeof val !== "string") return val;
    const trimmed = val.trim().toUpperCase();
    return trimmed === "" ? undefined : trimmed;
  },
  z.string().regex(/^[A-Z-]{2,6}$/, "El código debe tener 2 a 6 letras...").optional(),
);
```

### Filtros de la página

`search` (busca por `name` **o** `code`, insensible a mayúsculas), `estado` (active/inactive/all), `institucion` (solo SUPER_ADMIN). Layout visual idéntico a usuarios (apilado en mobile, fila en desktop, input acotado).

---

## 16. Módulo Años escolares — estado y decisiones

### Reglas de negocio

- Un año escolar **siempre** pertenece a una institución. `institutionId` es obligatorio.
  - SUPER_ADMIN elige la institución en el form.
  - Otros roles: el servidor fuerza su propio `institutionId` vía `resolveInstitutionIdForCreate`.
- El nombre es libre (2-30 caracteres) y único por institución. Constraint `@@unique([institutionId, name])`.
  - Casos válidos: `"2026"`, `"2025-2026"`, `"Ciclo I 2025"`. Cada institución elige su convención.
- `startDate` y `endDate` son **obligatorias**. `endDate > startDate` (validado en el schema Zod).
- **No se permite solapamiento** de fechas entre años NO soft-deleted de la misma institución. Validado en `create-anio` y `update-anio` con la condición `start1 <= end2 && end1 >= start2`.
- Soft delete con `deletedAt`. Pre-check de unicidad de `name` NO filtra por `deletedAt` (ver sección 7.1).

### Semántica especial del `active`

A diferencia de Group/Subject (donde `active` = "en catálogo"), en SchoolYear `active = true` significa **"es el año vigente"**. Solo uno activo a la vez por institución.

- **Crear**: el año se crea siempre con `active: false`. La activación es explícita para evitar desactivar otro año sin confirmación del usuario.
- **Estado "0 activos"**: permitido como estado de transición (entre el cierre de un año y la apertura del siguiente).
- **Activación con auto-reemplazo**: al toggle de inactivo → activo, si ya hay otro año activo en la institución, la action lo desactiva primero (dos updates en secuencia + dos audit logs). El dialog muestra el reemplazo antes de confirmar; el toast lo confirma después: `"Año X activado (Y desactivado)"`.
- **MongoDB sin transacciones**: el reemplazo no es atómico. Aceptamos la mínima ventana de inconsistencia porque es uso administrativo de baja concurrencia.

### Toggle (activar/desactivar)

- Permitido para SUPER_ADMIN, ADMIN y COORDINADOR (`anios.edit`).
- El dialog muestra tres escenarios:
  - Activar con año activo existente → "Esto desactivará el año X y activará Y".
  - Activar sin año activo → "Este pasará a ser el vigente".
  - Desactivar → "La institución quedará sin año vigente".
- Además muestra conteo de assignments y enrollments asociadas (informativo, no bloquea).

### Eliminar

- Solo SUPER_ADMIN y ADMIN (`anios.delete`).
- **Bloqueado si tiene CUALQUIER assignment o enrollment** asociado (no solo activas). Justificación: el año escolar es la unidad de archivo histórico; eliminarlo huerfanaría las matrículas pasadas.
- Si no hay dependencias: soft delete (`deletedAt = now()`).
- Audit log con `action: "DELETE"`.

### Tipo principal

```ts
// features/anios/types.ts
type AnioConRelaciones = Prisma.SchoolYearGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    _count: { select: { assignments: true; enrollments: true } };
  };
}>;
```

### Schema Zod

`lib/schemas/anio-form-schema.ts` usa `z.preprocess` para fechas (acepta string `"YYYY-MM-DD"` o `Date`) y `optionalObjectId`:

```ts
const dateField = (label: string) =>
  z.preprocess(
    (val) => {
      if (val instanceof Date) return val;
      if (typeof val === "string" && val.trim() !== "") return new Date(val);
      return val;
    },
    z.date({ message: `${label} inválida` }),
  );
```

### Filtros de la página

`search` (por `name`), `estado` (active/inactive/**all como default**), `institucion` (solo SUPER_ADMIN).

> **Nota:** el default del filtro estado es `"all"`, no `"active"` como en otros módulos. Razón: el activo es uno solo y los inactivos son históricos valiosos; filtrar por activo escondería casi todo.

### Orden del listado

`orderBy: [{ startDate: "desc" }, { name: "desc" }]` — más reciente primero.

---

## 17. Deuda técnica

- No hay tests automatizados para ninguno de los módulos nuevos (instituciones, grupos, activar/desactivar).
- Opciones de rol dinámicas en form de edición para caso SUPER_ADMIN editando SUPER_ADMIN.
- Cleanup de `useEffect` en `UsuarioEditDialog` (race condition al abrir/cerrar rápido).
- Revisar coherencia entre `expiresIn` (30 días) y `maxAge` (8 horas) de cookie en Better Auth.
- Desactivación/reactivación de instituciones (análisis de impacto pendiente).

---

## 18. Próximos módulos sugeridos

1. **Asignaciones (Assignment)** — relaciona grupo + materia + profesor + año escolar. Acá es donde "se usan" Grupos, Materias y Años escolares. La regla "no se puede asignar materia inactiva" se valida en este módulo.
2. **Matrículas / Alumnos** — estudiantes matriculados en grupos por año escolar.
3. **Asistencia** — registro diario por asignación.
4. **Testing mínimo de regresión** — server actions críticas, permisos multi-tenant.

---

## 19. Lo que NO hacer

```txt
❌ No usar middleware.ts — usar proxy.ts (Next.js 16)
❌ No castear null a Prisma.InputJsonValue en campos Json — usar Prisma.JsonNull
❌ No confiar en institutionId del cliente sin resolveInstitutionId*
❌ No validar permisos solo en frontend — el backend siempre replica el check
❌ No olvidar validar el rol asignado en updates — evita escalada de privilegios
❌ No usar prisma.$transaction con MongoDB — soporte limitado
❌ No actualizar state del dialog en onClose — hacerlo en useEffect cuando abre
❌ No importar Sonner directamente en componentes — usar el helper feedback
❌ No crear types de dominio en lib/ — van en features/X/types.ts
❌ No hardcodear checks de permisos — agregar al mapa PERMISSIONS
❌ No eliminar ni hacer soft delete de instituciones por ahora
❌ No auto-reasignar dependencias al desactivar usuarios, grupos o materias
❌ No iniciar sesión automáticamente después del registro público
❌ No tratar active=false como borrado lógico
❌ No usar .optional().or(z.literal("")) en Zod v4 con react-hook-form — usar z.preprocess
❌ No filtrar por deletedAt:null en el pre-check de unicidad (ver sección 7.1) — el constraint de BD incluye todos los registros
❌ No permitir que el director de un grupo sea un rol distinto de PROFESOR
❌ No incluir nivel/grado en el code de una materia — eso es propiedad del Group, no del Subject
❌ No revertir el cambio de overflow-hidden en FilterSelect
❌ No crear un Año escolar con active=true por defecto — la activación es siempre explícita para evitar desactivar otro sin confirmación
❌ No eliminar un Año escolar que tenga assignments o enrollments asociados (aunque no estén activos) — perdería el contexto histórico
```

---

## 20. Variables de entorno relevantes

```env
DATABASE_URL          # MongoDB connection string
REGISTRATION_CODE     # Código secreto para registro público de instituciones
BETTER_AUTH_SECRET    # Secret de Better Auth
```

---

## 21. Cómo trabajamos

- Pasos pequeños con verificación entre cada uno.
- Compartir archivos relevantes antes de codear si la respuesta depende de su contenido actual.
- Decisiones con trade-offs explícitos cuando hay opciones.
- Un módulo grande = varios commits pequeños.
- Si una suposición sale mal, se rehace bien; no se parchea encima sin entender la causa.
- Primero seguridad y multi-tenant, luego UI.
- Toda acción sensible se valida en servidor aunque la UI ya oculte botones.
- Generar `estructura.txt` antes de cada sesión para mantener el snapshot sincronizado.
