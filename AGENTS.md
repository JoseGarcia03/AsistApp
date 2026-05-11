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

Esta sección tiene dos partes:

1. **Snapshot actual compartido por el repo**: refleja los archivos/carpetas que existen en el árbol enviado.
2. **Estructura esperada tras aplicar la última sesión**: refleja los módulos que, según el contexto funcional reciente, deben existir o verificarse.

> Regla práctica para agentes: si hay conflicto entre el contexto funcional y el árbol real, **verificar el repo antes de asumir que un archivo existe**. No inventar imports ni rutas.

### 2.1 Snapshot actual compartido

```txt
.gitignore
.vscode/settings.json
AGENTS.md
CLAUDE.md
README.md
app/(auth)/login/page.tsx
app/(dashboard)/dashboard/page.tsx
app/(dashboard)/layout.tsx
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
features/auth/login/login-container.tsx
features/auth/login/login-footer.tsx
features/auth/login/login-form.tsx
features/auth/login/login-header.tsx
features/auth/login/login-logo.tsx
features/usuarios/actions/create-usuario.ts
features/usuarios/actions/update-usuario.ts
features/usuarios/components/get-row-actions.ts
features/usuarios/components/usuario-create-dialog.tsx
features/usuarios/components/usuario-create-form.tsx
features/usuarios/components/usuario-edit-dialog.tsx
features/usuarios/components/usuario-edit-form.tsx
features/usuarios/components/usuario-form-skeleton.tsx
features/usuarios/components/usuario-row-menu.tsx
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
lib/hooks/use-dialog-param.ts
lib/permissions/index.ts
lib/schemas/auth.schema.ts
lib/schemas/usuario-form-schema.ts
next.config.ts
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
postcss.config.mjs
prisma.config.ts
prisma/schema.prisma
prisma/seed.ts
proxy.ts
public/file.svg
public/globe.svg
public/next.svg
public/vercel.svg
public/window.svg
tsconfig.json
```

### 2.2 Estructura organizada por dominio, según snapshot actual

```txt
app/
  (auth)/
    login/
      page.tsx
  (dashboard)/
    layout.tsx
    dashboard/
      page.tsx
    usuarios/
      loading.tsx
      page.tsx
  api/
    auth/[...all]/route.ts
  favicon.ico
  globals.css
  layout.tsx
  page.tsx

components/
  forms/
    field.tsx
    filter-select.tsx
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
  auth/
    login/
      login-container.tsx
      login-footer.tsx
      login-form.tsx
      login-header.tsx
      login-logo.tsx
  usuarios/
    actions/
      create-usuario.ts
      update-usuario.ts
    components/
      get-row-actions.ts
      usuario-create-dialog.tsx
      usuario-create-form.tsx
      usuario-edit-dialog.tsx
      usuario-edit-form.tsx
      usuario-form-skeleton.tsx
      usuario-row-menu.tsx
      usuarios-cards-skeleton.tsx
      usuarios-cards.tsx
      usuarios-empty.tsx
      usuarios-filters.tsx
      usuarios-header-actions.tsx
      usuarios-table-skeleton.tsx
      usuarios-table.tsx
    types.ts

lib/
  auth/
    client.ts
    server.ts
  constants/
    navigation.ts
    search-filters.ts
  db/
    prisma.ts
  helpers/
    audit-log.ts
    feedback-toast.ts
    generate-password.ts
    require-session.ts
    resolve-institution-id.ts
    scope.ts
  hooks/
    use-dialog-param.ts
  permissions/
    index.ts
  schemas/
    auth.schema.ts
    usuario-form-schema.ts

prisma/
  schema.prisma
  seed.ts

proxy.ts
```

### 2.3 Archivos esperados por el contexto funcional reciente

Según la última sesión de trabajo, deben existir o verificarse estos archivos/rutas. Si todavía no aparecen en el snapshot, tratarlos como **pendientes de sincronizar, crear o confirmar en la rama correcta**.

```txt
app/(auth)/registro/page.tsx
app/(dashboard)/instituciones/page.tsx
app/(dashboard)/instituciones/loading.tsx                         # opcional si se replica patrón de usuarios
features/instituciones/actions/create-institucion.ts
features/instituciones/actions/create-public-institution.ts
features/instituciones/actions/update-institucion.ts
features/instituciones/components/institucion-create-dialog.tsx
features/instituciones/components/institucion-edit-dialog.tsx
features/instituciones/components/instituciones-table.tsx
features/instituciones/components/instituciones-cards.tsx
features/instituciones/components/instituciones-filters.tsx
features/instituciones/components/instituciones-header-actions.tsx
features/instituciones/components/get-row-actions.ts
features/instituciones/types.ts
features/usuarios/actions/get-user-impact.ts
features/usuarios/actions/toggle-user-active.ts
lib/helpers/slugify.ts
lib/schemas/institucion-form-schema.ts
lib/schemas/registro-institucion-schema.ts
```

### 2.4 Diferencias importantes detectadas

El snapshot actual compartido todavía **no muestra**:

- Ruta pública `app/(auth)/registro/page.tsx`.
- Ruta dashboard `app/(dashboard)/instituciones/page.tsx`.
- Carpeta `features/instituciones/`.
- Actions `get-user-impact.ts` y `toggle-user-active.ts` dentro de `features/usuarios/actions/`.
- Helper `lib/helpers/slugify.ts`.
- Schemas de instituciones/registro.

Esto no invalida el contexto funcional reciente, pero sí significa que el próximo agente debe revisar si:

1. El árbol enviado salió de una rama anterior.
2. Los cambios de instituciones/activar usuarios todavía no se guardaron en disco.
3. Los archivos existen con nombres distintos.
4. Falta aplicar la implementación aunque la decisión funcional ya esté definida.

### 2.5 Reglas de estructura no negociables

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
Group         id, institutionId, name, description?, directorId?(User), active
Subject       id, institutionId, name, code?, description?, active
Assignment    id, institutionId, schoolYearId, groupId, subjectId, teacherId, isSubstitute, active
Enrollment    id, institutionId, schoolYearId, studentId, groupId, status(EnrollmentStatus), closedAt?, closedBy?, observations?
Attendance    id, assignmentId, studentId, date, present(AttendanceStatus), observation?, editedAt?, editedBy?
AuditLog      id, institutionId?, userId?, action(AuditAction), model, recordId, changes(Json?), createdAt
```

### Enums

```ts
Role = SUPER_ADMIN | ADMIN | COORDINADOR | PROFESOR | ESTUDIANTE;
EnrollmentStatus =
  ACTIVE | PROMOTED | REPEATED | WITHDRAWN | TRANSFERRED | GRADUATED;
AttendanceStatus = PRESENT | ABSENT | LATE | JUSTIFIED | UNAUTHORIZED;
AuditAction = CREATE | UPDATE | DELETE;
```

### Constraints importantes

- `User`: `@@unique([institutionId, email])` y `@@unique([institutionId, document])`.
- `SUPER_ADMIN` tiene `institutionId = null`.
- `Institution` no tiene `institutionId`; es la raíz del multi-tenant.
- `Attendance.date` siempre normalizado a medianoche UTC: `2025-05-08T00:00:00Z`.
- No usar `prisma.$transaction` con MongoDB por soporte limitado.
- Los datos históricos no se eliminan cuando un usuario se desactiva.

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

can(role, permission); // check simple
canAny(role, [...permissions]); // al menos uno
canAll(role, [...permissions]); // todos
canEditUser(actor, target); // regla especial: considera rol + institución + active
```

### `TargetLike`

`TargetLike` debe incluir `active: boolean` para que todas las acciones que usan `canEditUser` puedan evaluar correctamente el estado del usuario.

```ts
type TargetLike = {
  id: string;
  role: Role;
  institutionId: string | null;
  active: boolean;
};
```

### Permisos existentes conocidos

- `usuarios.view`
- `usuarios.create`
- `usuarios.edit`
- `usuarios.create_admin`
- `instituciones.view`
- `instituciones.manage`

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
  allowSuperAdminGlobal: false,
});
if (!resolved.ok) {
  return {
    success: false,
    error: resolved.error,
    fieldErrors: resolved.fieldErrors,
  };
}
const finalInstitutionId = resolved.institutionId;

// Al EDITAR
const finalInstitutionId = resolveInstitutionIdForUpdate({
  actor,
  requested: parsed.data.institutionId,
  current: target.institutionId,
});
```

`allowSuperAdminGlobal: true` solo si el recurso puede tener `institutionId = null`, como otro `SUPER_ADMIN` o un recurso global real.

### `lib/helpers/audit-log.ts`

```ts
await auditLog({
  userId: actor.id, // siempre string — no null ni undefined
  institutionId: finalInstitutionId,
  action: "CREATE" | "UPDATE" | "DELETE",
  model: "User", // nombre exacto del modelo Prisma
  recordId: created.id,
  before: snapshot, // opcional, para UPDATE y DELETE
  after: created, // opcional, para CREATE y UPDATE
});
```

Características:

- Nunca lanza errores.
- Sanitiza campos sensibles.
- Calcula diff en `UPDATE`.
- No inserta si el diff está vacío.

### `lib/helpers/scope.ts`

```ts
institutionScope(actor, optionalInstitutionFilter?)
```

- `SUPER_ADMIN` ve todo o filtra por institución específica.
- Resto de roles solo ve su institución.

### `lib/helpers/slugify.ts`

```ts
slugify(name: string): string
// "Colegio Ñoño" → "colegio-nono"
```

Reglas:

- Función pura.
- Sin dependencias externas.
- Normaliza acentos.
- Convierte espacios a guiones.
- Usa minúsculas.
- Si el slug viene vacío en registro/creación de institución, se autogenera desde `name`.

---

## 7. Patrón estándar de server action

```ts
"use server";

export async function createXAction(
  input: XCreateInput,
): Promise<ActionResult> {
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
  if (!resolved.ok) {
    return {
      success: false,
      error: resolved.error,
      fieldErrors: resolved.fieldErrors,
    };
  }

  // 5. Lógica de negocio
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

## 8. Convenciones de código

- **Idioma:** UI en español Colombia. Variables y código en inglés. Comentarios en español solo si aportan.
- **Imports:** siempre alias `@/`. Nunca relativos largos (`../../..`).
- **Tipos:** `interface` para props de componentes, `type` para uniones/shapes derivados.
- **Toasts:** siempre vía helper `feedback`. No importar Sonner directamente en componentes.
- **Dialogs:** usar `useDialogParam("nuevo" | "editar")`; la URL es fuente de verdad.
- **Reset de dialogs:** resetear state al abrir, no al cerrar.
- **Form dialogs:** usar `components/ui/form-dialog.tsx`.
- **Row actions:** usar/reutilizar `components/ui/row-actions.tsx` para menús por fila.
- **No usar `bcrypt`:** Better Auth maneja el hashing.
- **Passwords temporales:** generadas en backend con `lib/helpers/generate-password.ts`. Mostrar una sola vez al admin.

---

## 9. Auth (Better Auth)

- Config servidor: `lib/auth/server.ts`.
- Config cliente: `lib/auth/client.ts`.
- Campos custom en `User`: `lastname`, `document`, `role`, `institutionId`, `lastLoginAt`, `deletedAt`.
- No poner `defaultValue` en `role`; debe ser explícito al crear.
- Hook `after` en `/sign-in/email` actualiza `lastLoginAt`.
- `cookiePrefix: "asistapp"`; importante para `getSessionCookie` en `proxy.ts`.
- Sin OAuth por ahora.
- Un usuario con `active = false` no puede iniciar sesión.

---

## 10. Protección de rutas (`proxy.ts`)

- `proxy.ts` en la raíz, función llamada `proxy`.
- No usar `middleware.ts` en Next.js 16.
- Solo lee la cookie, no toca BD.
- Sin sesión + ruta protegida → `/login`.
- Con sesión + ruta pública (`/login`, `/forgot-password`, `/reset-password`) → `/dashboard`.
- Validación real de sesión ocurre en `getActor()` dentro de cada page/action como defensa en profundidad.

---

## 11. Estado actual del proyecto

> Nota de consistencia: el contexto funcional reciente marca Instituciones y activar/desactivar usuarios como completados, pero el snapshot de estructura compartido todavía no muestra varios archivos esperados. Antes de continuar código, verificar rama/archivos reales y sincronizar esta guía si el repo ya cambió.

### Módulos cerrados funcionalmente ✅

#### Auth

- Login.
- Protección de rutas.
- Actualización de `lastLoginAt`.
- Bloqueo de login para usuarios inactivos.

#### Usuarios

- Listado.
- Creación.
- Edición.
- Vista/detalle según flujo actual.
- Permisos.
- Audit log.
- Activar/desactivar usuarios.

#### Instituciones

- Registro público `/registro`.
- Creación interna desde panel de `SUPER_ADMIN`.
- Lista completa para `SUPER_ADMIN`.
- Filtros.
- Paginación.
- Edición.
- Uso de menú de acciones por fila.

### Infraestructura activa

- Helpers estables según contexto funcional: `getActor`, `requireActor`, `resolveInstitutionId*`, `auditLog`, `scope`, `slugify`, `can*`, `canEditUser`. Verificar que `slugify.ts` exista en el repo actual.
- Sidebar responsive con drawer en mobile.
- Sidebar incluye el ítem `Instituciones`.
- `proxy.ts` activo para protección de rutas.
- Toasts con Sonner mediante helper `feedback`.
- `components/ui/row-actions.tsx` reutilizado para usuarios e instituciones.

### Testing

- Aún no hay tests cubriendo las funcionalidades nuevas de instituciones ni activar/desactivar usuarios.

---

## 12. Módulo Usuarios — estado y decisiones

### Funcionalidad disponible

- Crear usuarios.
- Editar usuarios.
- Ver/listar usuarios.
- Activar/desactivar usuarios.
- Validar permisos por rol e institución.
- Registrar cambios en audit log.

### Activar/desactivar usuarios

Objetivo: permitir a `ADMIN` y `SUPER_ADMIN` desactivar o reactivar usuarios del sistema, considerando las dependencias activas de los `PROFESORES`.

Reglas:

- Un usuario desactivado no puede iniciar sesión.
- Sus datos históricos permanecen intactos: audit logs, asistencias y registros asociados.
- Las dependencias activas no se modifican automáticamente.
- Si un profesor tiene asignaturas o grupos dirigidos, el coordinador/admin debe reasignarlas manualmente.
- Antes de desactivar/reactivar, el diálogo de confirmación muestra advertencias con el número de dependencias activas.

Server actions implementadas según contexto funcional reciente; verificar existencia en el repo actual:

- `getUserImpact`
- `toggleUserActive`

Componentes/helpers relacionados:

- `features/usuarios/components/get-row-actions.ts`
  - Incluye `edit`.
  - Incluye toggle: `Activar` / `Desactivar`.
- `lib/permissions/index.ts`
  - `TargetLike` ahora requiere `active: boolean`.

---

## 13. Módulo Instituciones — estado y decisiones

Objetivo: permitir el registro autogestionado de colegios con su primer `ADMIN`, y ofrecer al `SUPER_ADMIN` una lista completa de instituciones con filtros, paginación y edición.

### Canales de creación

#### Registro público (`/registro`)

- Cualquier persona con el enlace y el código secreto puede crear una institución y su propia cuenta de `ADMIN`.
- Protegido por `REGISTRATION_CODE` en variable de entorno.
- Ejemplo de código usado en entorno: `COLEGIOS2026-INICIO`.
- Si el código no coincide, se rechaza el registro con un field error específico.
- El público no inicia sesión automáticamente.
- Al completar el registro, se muestra pantalla de éxito y enlace a `/login`.

#### Creación interna desde panel de `SUPER_ADMIN`

- Se hace mediante modal desde la página de instituciones.
- Crea una institución vacía, sin admin inicial.
- Solo `SUPER_ADMIN` puede usar esta acción.
- El botón `Registrar institución` está en el header de la página de instituciones.

### Lista de instituciones

La página de instituciones incluye:

- Lista completa para `SUPER_ADMIN`.
- Filtros.
- Paginación.
- Acciones por fila.
- Conteo de usuarios por institución.
- Último `ADMIN` creado por institución.

### Edición de instituciones

Campos editables:

- `name`
- `email`
- `phone`
- `active` / estado, si está expuesto en el formulario actual

Campos no editables:

- `slug` es solo lectura.

Reglas:

- El slug es opcional al crear.
- Si el slug viene vacío, se autogenera desde el nombre con `slugify`.
- No implementar eliminación de instituciones por ahora.
- No implementar soft delete de instituciones por ahora.
- La desactivación/reactivación formal de instituciones queda pendiente porque requiere análisis de impacto sobre usuarios, grupos, materias, asignaciones y demás dependencias.

> Nota importante: aunque el modelo tiene `active`, no tratar la desactivación de instituciones como un flujo cerrado hasta implementar su análisis de impacto completo.

---

## 14. Deuda técnica y próximos módulos

### Deuda técnica actual

- No hay tests automatizados para:
  - Registro público de instituciones.
  - Creación interna de instituciones.
  - Edición de instituciones.
  - Activar/desactivar usuarios.
  - Cálculo de impacto de usuarios.
- Opciones de rol dinámicas en form de edición, especialmente caso `SUPER_ADMIN` editando `SUPER_ADMIN`.
- Cleanup de `useEffect` en `UsuarioEditDialog` para evitar race condition al abrir/cerrar rápido.
- Revisar coherencia entre `expiresIn` de 30 días y `maxAge` de 8 horas en cookie de Better Auth.

### Próximos módulos sugeridos

1. **Desactivar/reactivar instituciones**
   - Requiere análisis de impacto.
   - Revisar usuarios activos.
   - Revisar grupos, materias, asignaciones, matrículas y asistencias.
   - Definir si bloquear login de todos los usuarios de la institución.

2. **Invitaciones por email**
   - Reemplazar o complementar el código secreto del registro público.
   - Puede servir para invitar admins directamente.
   - Mantener como opción futura, no urgente.

3. **Testing mínimo de regresión**
   - Server actions críticas.
   - Permisos multi-tenant.
   - Validaciones de Zod.
   - Casos de usuario inactivo.

---

## 15. Lo que NO hacer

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
❌ No eliminar instituciones por ahora
❌ No hacer soft delete de instituciones por ahora
❌ No auto-reasignar dependencias al desactivar usuarios
❌ No iniciar sesión automáticamente después del registro público
❌ No tratar active=false como borrado lógico
```

---

## 16. Variables de entorno relevantes

```env
DATABASE_URL          # MongoDB connection string
REGISTRATION_CODE     # Código secreto para registro público de instituciones
BETTER_AUTH_SECRET    # Secret de Better Auth
```

---

## 17. Cómo trabajamos

- Pasos pequeños con verificación entre cada uno.
- Compartir archivos relevantes antes de codear si la respuesta depende de su contenido actual.
- Decisiones con trade-offs explícitos cuando hay opciones.
- Un módulo grande = varios commits pequeños.
- Si una suposición sale mal, se rehace bien; no se parchea encima sin entender la causa.
- Primero seguridad y multi-tenant, luego UI.
- Toda acción sensible se valida en servidor aunque la UI ya oculte botones.
