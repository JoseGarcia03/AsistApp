# Delta for report-audit

## ADDED Requirements

### Requirement: Reporte de auditoría con permisos granulares

El sistema DEBE mostrar una tabla de AuditLog restringida a ADMIN y SUPER_ADMIN. Otros roles reciben 403.

**Filtros obligatorios** (searchParams):
- `userId` (opcional)
- `model` (opcional: `Enrollment`, `Attendance`, `Assignment`, etc.)
- `action` (opcional: `CREATE`, `UPDATE`, `DELETE`)
- `dateFrom` (obligatorio, default: hace 7 días)
- `dateTo` (obligatorio, default: hoy)

**Scope**: ADMIN ve solo registros de su institución; SUPER_ADMIN ve todo.

#### Scenarios

- GIVEN ADMIN autenticado
- WHEN visita `/reportes/auditoria`
- THEN ve solo AuditLog con `institutionId = actor.institutionId`
- AND recibe 403 si intenta ver registros de otra institución

- GIVEN COORDINADOR autenticado
- WHEN visita `/reportes/auditoria`
- THEN recibe 403 (no tiene acceso)

- GIVEN PROFESOR autenticado
- WHEN visita `/reportes/auditoria`
- THEN recibe 403

- GIVEN SUPER_ADMIN autenticado
- WHEN visita `/reportes/auditoria`
- THEN ve todos los AuditLog del sistema
- AND puede filtrar por `institutionId` (opcional, solo SUPER_ADMIN)

---

### Requirement: Rango de fecha máximo 30 días por defecto

El sistema DEBE restringir el rango de fechas a máximo 30 días para evitar queries costosos.

- GIVEN `dateFrom=2026-01-01` y `dateTo=2026-05-16` (>30 días)
- WHEN aplica filtro
- THEN muestra error: "El rango de fechas no puede exceder 30 días"
- AND no ejecuta la query

- GIVEN rango válido ≤30 días
- WHEN aplica filtro
- THEN ejecuta query normalmente

- GIVEN visita sin params
- WHEN carga `/reportes/auditoria`
- THEN usa default: `dateFrom` = hace 7 días, `dateTo` = hoy
- AND muestra mensaje indicando el rango activo

---

### Requirement: Paginación obligatoria

La tabla de auditoría DEBE estar paginada con máximo 50 registros por página.

- GIVEN más de 50 registros en el rango de fechas
- WHEN carga `/reportes/auditoria`
- THEN muestra página 1 con 50 registros
- AND controles de navegación: Anterior, página actual, Siguiente

- GIVEN en página 3
- WHEN hace click en "Siguiente"
- THEN avanza a página 4

---

### Requirement: Export CSV de auditoría

- GIVEN ADMIN o SUPER_ADMIN con `reportes.export`
- WHEN exporta
- THEN archivo CSV con columnas: Fecha, Usuario, Modelo, Acción, ID Registro, Cambios (JSON stringified), Institución

**Formato CSV**:
- Encoding UTF-8
- Headers: `Fecha,Usuario,Modelo,Acción,ID Registro,Cambios,Institución`
- Fecha formato: `YYYY-MM-DD HH:mm:ss`
- Cambios: JSON.stringify del objeto changes, sin saltos de línea internos

---

### Requirement: Ordenamiento por defecto

- GIVEN carga de auditoría sin params de orden
- WHEN consulta se ejecuta
- THEN retorna registros ordenados por `createdAt` DESC (más reciente primero)
- AND no permite cambiar el orden por ser solo lectura