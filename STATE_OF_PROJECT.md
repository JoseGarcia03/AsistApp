# State of the Project — AsistApp v4 Audit Report

> Audit date: 2026-05-16  
> Scope: Full codebase review for feature completeness, schema alignment, architecture compliance, and known risks.

---

## 1. Features Implemented

| Feature | Route | CRUD | UI Pages | Server Actions | Tests | Status |
|---------|-------|------|----------|----------------|-------|--------|
| **Dashboard** | `/dashboard` | — | KPI Cards + Shortcuts | `getDashboardKpisAction` | No | ✅ Complete |
| **Grupos** | `/grupos`, `/grupos/[id]` | ✅ C/R/U/D/Toggle/Delete | List, Detail (matrículas panel), Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Materias** | `/materias` | ✅ C/R/U/D/Toggle/Delete | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Años Escolares** | `/anos-escolares` | ✅ C/R/U/D/Toggle/Delete | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Asignaciones** | `/asignaciones` | ✅ C/R/U/D/Toggle/Delete | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Alumnos** | `/alumnos` | ✅ C/R/U/D/Toggle/Delete | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Matrículas** | `/matriculas`, `/grupos/[id]` | ✅ C/R/U/Withdraw/Transfer | Global list, Group panel, Dialogs | `create`, `update`, `withdraw`, `impact` | No | ✅ Complete |
| **Asistencia** | `/asistencia`, `/asistencia/[assignmentId]` | Register, Edit, Bulk, Summary | List, Sheet (take view), Edit dialog | `register`, `edit`, `bulk-mark`, `get-sheet`, `get-summary`, `get-session-panel` | **Yes (7 files)** | ✅ Complete |
| **Instituciones** | `/instituciones` | ✅ C/R/U/D/Toggle/Delete + Register | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact`, `register` | No | ✅ Complete |
| **Usuarios** | `/usuarios` | ✅ C/R/U/D/Toggle/Delete | List, Cards, Dialogs | `create`, `update`, `delete`, `toggle`, `impact` | No | ✅ Complete |
| **Auth** | `/login`, `/registro` | Sign-in, Sign-up | Login page, Register page | `auth/api` handler | No | ✅ Complete |
| **Reportes** | `/reportes/*` | Read (tabular) | Hub + 4 sub-reportes | `getReport*` | No | ✅ Complete |
| **Configuración** | `/configuracion` (nav) | ❌ None | ❌ None | ❌ None | No | 🔴 Missing (sidebar item disabled) |

### Key Findings
- **10 out of 13 navigation items** have full CRUD implementations with consistent UI patterns (table + cards + dialogs + filters + skeletons + empty states).
- **Asistencia** is the only feature with unit tests.
- **Dashboard** has KPI cards (attendance, enrollments, active assignments) and role-based shortcuts.
- **Reportes** has a hub with 4 tabular reports (Attendance, Enrollments, Assignments/Substitutes, Audit) with filters, KPIs, pagination, and CSV export.
- **Configuración** exists in the sidebar but is disabled (no page implemented).

---

## 2. Database Schema Overview

### Models (Prisma + MongoDB)

| Model | Purpose | UI / Feature Counterpart |
|-------|---------|--------------------------|
| `Institution` | Multi-tenant root | Instituciones |
| `User` | All users (students, teachers, admins) | Usuarios, Alumnos |
| `SchoolYear` | Academic calendar | Años Escolares |
| `Group` | Class/course groups | Grupos |
| `Subject` | Academic subjects | Materias |
| `Assignment` | Teacher↔Group↔Subject links | Asignaciones |
| `Enrollment` | Student↔Group↔Year links | Matrículas |
| `Attendance` | Daily attendance records | Asistencia |
| `AuditLog` | Change auditing | ❌ **No UI viewer** |
| `Session` | Better Auth sessions | Internal (auth only) |
| `Account` | Better Auth accounts | Internal (auth only) |
| `Verification` | Better Auth verifications | Internal (auth only) |

### Relationships Summary
- `Institution` is the top-level tenant. All academic models have `institutionId`.
- `User` has role-based polymorphism: `SUPER_ADMIN`, `ADMIN`, `COORDINADOR`, `PROFESOR`, `ESTUDIANTE`.
- `Assignment` links `User` (teacher) → `Group` → `Subject` → `SchoolYear`. Supports substitute logic (`isSubstitute`, `substitutingFor`).
- `Enrollment` enforces one student per school year (`@@unique([studentId, schoolYearId])`).
- `Attendance` is normalized to midnight per day (`@@unique([assignmentId, studentId, date])`).
- Soft delete via `deletedAt` is used on all major models **except** `Attendance`, `Enrollment`, `Assignment` (partial), `Session`, `Account`, `Verification`.

### Schema Models Without UI
- **AuditLog** — written on every CREATE/UPDATE/DELETE but never read or displayed.
- **Session / Account / Verification** — Better Auth internals, no UI needed.

---

## 3. TODOs, FIXMEs, and Pending Work

A codebase-wide search (`TODO`, `FIXME`, `HACK`, `XXX`, `pending`, `falta`, `missing`, `not implemented`) yielded **very few actual code issues**:

| File | Line | Context |
|------|------|---------|
| `features/asistencia/hooks/use-attendance-save.ts:143` | `// Clear all pending timers` | **Not a TODO** — normal code comment about `setTimeout` cleanup. |
| `openspec/changes/archive/.../tasks.md:12,16` | `Chain strategy: pending` | **SDD artifact**, not code. |
| `features/materias/actions/create-materia.ts:59` | `// El constraint @@unique([institutionId, name]) aplica a TODOS los registros` | **Documented pattern**, not a TODO. |
| `features/grupos/actions/create-grupo.ts:59` | Same as above | Documented pattern. |

**Verdict:** The codebase is remarkably clean of TODO/FIXME comments. Either the team finishes work before merging, or unfinished work is not marked. This is generally positive but means there is **no in-code trail of known technical debt**.

---

## 4. Testing State

| Aspect | Status |
|--------|--------|
| **Unit/Integration** | Vitest + `@testing-library/react` + `happy-dom`. 8 test files exist: 7 in `features/asistencia/__tests__/`, 1 in `hooks/__tests__/`. |
| **Test runner** | `pnpm test` → `vitest run`. `pnpm test:watch` → `vitest`. |
| **E2E** | Playwright configured (`playwright.config.ts`) with `.env.test`, web server on port 3000, projects: `setup`, `superadmin`, `public`. **Zero `.spec.ts` files** in `e2e/` — directory does not exist. |
| **Coverage** | Effectively zero outside `asistencia`. No `__tests__` directories found in any other feature. |

### Red Flag
- `pnpm test` will pass with almost no coverage. Playwright is a fully configured ghost.

---

## 5. Architecture & Code Quality Checks

### Server Action Pattern Compliance

The required pattern is:
`"use server"` → Session (`getActor`) → Permission (`can(...)`) → Zod validation → Resolve `institutionId` → Prisma operation → `auditLog(...)` → `revalidatePath(...)`

**Samples audited:**
- `features/grupos/actions/create-grupo.ts` ✅
- `features/grupos/actions/update-grupo.ts` ✅ (adds scope check before update; acceptable deviation)
- `features/asignaciones/actions/create-asignacion.ts` ✅
- `features/alumnos/actions/create-alumno.ts` ✅
- `features/usuarios/actions/create-usuario.ts` ✅
- `features/matriculas/actions/create-matricula.ts` ✅ (bulk pattern, still audits individually)
- `features/asistencia/actions/register-attendance.ts` ✅ (uses domain validation helpers, good)

**Result:** Every audited server action follows the pattern. The codebase is architecturally consistent.

### Prisma Imports
- `PrismaClient` is imported **only** in `lib/db/prisma.ts` (shared singleton) and `prisma/seed-test.ts` (seed script — acceptable).
- All other `@prisma/client` imports are **types only** (`Role`, `Prisma`, `AttendanceStatus`, `EnrollmentStatus`, `AuditAction`).
- **No direct PrismaClient bypassing detected.**

### Hardcoded Spanish Strings
- The AGENTS.md convention explicitly states: **"UI en español (Colombia)"**.
- Spanish error messages in server actions and UI labels are **by design**, not a code smell.
- No evidence of strings that should be extracted to constants but aren't.

---

## 6. Authentication & Multi-tenant

| Component | Status | Notes |
|-----------|--------|-------|
| **Better Auth Config** | ✅ | `lib/auth/server.ts` — custom fields (`lastname`, `document`, `role`, `institutionId`, `lastLoginAt`, `deletedAt`), hook for `lastLoginAt` on sign-in, cookie prefix `asistapp`, secure cookie attributes. |
| **Auth Handler** | ✅ | `app/api/auth/[...all]/route.ts` mounts Better Auth. |
| **Route Protection** | ✅ | `proxy.ts` gates by cookie only (no DB hit). Redirects unauthenticated to `/login`, authenticated-away from public routes to `/dashboard`. |
| **Session Re-validation** | ✅ | `app/(dashboard)/layout.tsx` re-validates session server-side. |
| **Permissions** | ✅ | `lib/permissions/index.ts` — `PERMISSIONS` map, `can`, `canAny`, `canAll`, `canEditUser`. Exhaustive switch on roles. |
| **Institution Resolution** | ✅ | `lib/helpers/resolve-institution-id.ts` — `resolveInstitutionIdForCreate` / `ForUpdate`. Clear SUPER_ADMIN vs scoped logic. |
| **Scope Helper** | ✅ | `lib/helpers/scope.ts` — `institutionScope()`, `isSuperAdmin()`. Edge case for non-SA without institution returns `{ institutionId: "__no_match__" }`. |
| **Require Session** | ✅ | `lib/helpers/require-session.ts` — `getActor()` (null-safe) and `requireActor()` (throws). Clean `ActorContext` shape. |

### Minor Issues
- `proxy.ts` references `/forgot-password` and `/reset-password` as public routes, but **no pages exist** for them.
- `proxy.ts` does not validate role/permission — it only checks cookie presence. Page-level and action-level gates handle authorization. This is the intended Next.js 16 pattern per AGENTS.md.

---

## 7. Known Issues / Red Flags

1. ~~**Dashboard Placeholder**~~ ✅ FIXED — Now renders KPI cards and role-based shortcuts.

2. ~~**Ghost Navigation Items**~~ ✅ FIXED — `/reportes` is fully implemented; `/configuracion` is disabled in the sidebar (no 404 risk).

3. **Missing Password Recovery Pages**  
   `proxy.ts` whitelists `/forgot-password` and `/reset-password`, but no routes exist.

4. **No Login Route at Root**  
   `app/page.tsx` redirects to `/login` (which exists under `app/(auth)/login`), but there is no top-level `app/login/page.tsx`. The `(auth)` route group works, but this could be fragile.

5. **Zero E2E Tests**  
   Playwright is fully configured but has no test files.

6. **Minimal Unit Test Coverage**  
   Only `asistencia` has tests. All other features (10+ CRUD modules) are untested.

7. **Audit Log Black Hole**  
   Every mutation writes to `AuditLog`, but there is no page, API, or component to read them.

8. **`.claude/worktrees/` in Repository**  
   A Claude Code worktree (`cool-cartwright-843db4`) is present in `.claude/`. It contains duplicate code and should be removed or added to `.gitignore`.

9. **No `middleware.ts`**  
   Correct per AGENTS.md (uses `proxy.ts` instead), but verify that `proxy.ts` is actually wired into Next.js via `next.config.ts` or similar. If not, the proxy may not be active.

---

## 8. What is Obviously Missing

Based on schema models with no UI and common SaaS features:

### High Priority (schema exists, UI missing)
- **Audit Log Viewer** — `AuditLog` model is fully populated but invisible.
- **Configuración Module** — sidebar item is disabled; needs institution settings, branding (logo upload), user preferences.
- **Dashboard Enhancements** — could add charts/graphs, recent activity feed, and alerts (currently has KPIs + shortcuts).

### Medium Priority (referenced but not built)
- **Forgot Password / Reset Password Pages** — referenced in `proxy.ts`.
- **Email Verification UI** — `emailVerified` field exists on `User`, but no verification flow surfaced.
- **User Profile / Self-Service** — users cannot change their own password or update profile.
- **Password Reset for Admins** — no way for an admin to force-reset a user's password.

### Low Priority (nice-to-have)
- **Data Export** — no CSV/Excel export for any list view.
- **Bulk Operations** — only `asistencia` has bulk mark. No bulk delete, bulk toggle, or bulk enrollment transfer.
- **Analytics / Charts** — `lucide-react` includes `BarChart2` but no chart library is in `package.json`.
- **Notification System** — no in-app notifications or email templates.
- **Mobile App / PWA** — no service worker or manifest.

---

## Summary Verdict

**AsistApp v4 is a mature, well-architected CRUD application with strong conventions.**

- ✅ Multi-tenant, role-based auth is robust.
- ✅ Server actions are uniform and secure.
- ✅ Schema is clean and fully utilized.
- ✅ UI patterns are consistent across features.
- 🟡 Configuración is not implemented (sidebar item disabled).
- 🔴 Testing coverage is minimal (only asistencia).
- 🔴 Password recovery flow is broken (pages missing).
- 🔴 `.claude/worktrees/` should be cleaned up.

**Recommended next priorities for a new senior developer:**
1. Add real dashboard widgets.
2. Build the Reportes module (attendance summaries, enrollment stats).
3. Create the Configuración page (institution profile, logo, settings).
4. Add forgot-password / reset-password pages.
5. Write unit tests for at least one non-asistencia feature to set the pattern.
6. Remove or `.gitignore` the `.claude/` worktree.
