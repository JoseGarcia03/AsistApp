# Spec: Reportes

## Executive Summary

Especificación completa para 5 reportes tabulares con KPI cards: report-hub, report-attendance, report-enrollment, report-assignment, report-audit. Todos operan bajo scope de institución, permisos `reportes.view` y `reportes.export`, y export CSV. Auditoría limitada a ADMIN/SUPER_ADMIN con rango máximo 30 días.

---

## 1. Report Hub

### Requirement: Hub de reportes visible según rol

El sistema DEBE mostrar en `/reportes` una lista de reportes disponibles filtrados por el rol del usuario autenticado. Cada reporte se presenta como una tarjeta navegable.

- GIVEN un usuario autenticado con rol ADMIN
- WHEN visita `/reportes`
- THEN ve tarjetas para: Dashboard KPIs, Asistencia, Matrículas, Asignaciones, Auditoría
- AND cada tarjeta muestra nombre, descripción breve e icono

- GIVEN un usuario autenticado con rol PROFESOR
- WHEN visita `/reportes`
- THEN ve tarjetas para: Dashboard KPIs (solo vista), Asistencia (solo sus datos)
- AND no ve Matrículas, Asignaciones ni Auditoría

- GIVEN un usuario sin permiso `reportes.view`
- WHEN intenta visitar `/reportes`
- THEN recibe error 403

#### Scenarios

- GIVEN SUPER_ADMIN autenticado
- WHEN visita `/reportes`
- THEN ve todos los reportes disponibles en el sistema

- GIVEN COORDINADOR autenticado
- WHEN visita `/reportes`
- THEN ve Dashboard KPIs, Asistencia, Matrículas, Asignaciones, Auditoría
- AND no ve opciones de export (eso es por reporte, no en hub)

---

### Requirement: Navegación a sub-rutas de reportes

El sistema DEBE permitir al usuario navegar desde cada tarjeta del hub hacia la página del reporte correspondiente.

- GIVEN usuario en `/reportes`
- WHEN hace click en tarjeta "Reporte de Asistencia"
- THEN navega a `/reportes/asistencia`

- GIVEN usuario en `/reportes`
- WHEN hace click en tarjeta "Reporte de Matrículas"
- THEN navega a `/reportes/matriculas`

---

## 2. Reporte de Asistencia

### Requirement: Reporte tabular de asistencia con filtros

El sistema DEBE mostrar una tabla de registros de asistencia filtrable por grupo, materia, fecha y estado. Los datos DEBEN estar restringidos al scope de la institución del usuario.

**Filtros obligatorios** (presentes en searchParams):
- `groupId` (opcional)
- `subjectId` (opcional)
- `dateFrom` (opcional, default: primer día del mes actual)
- `dateTo` (opcional, default: hoy)
- `status` (opcional: `present`, `absent`, `late`, `justified`)

**KPIs obligatorios** (siempre visibles sobre la tabla):
- Total registros en rango
- Presentes (count y %)
- Ausentes (count y %)
- Retardos (count y %)
- Justificados (count y %)

#### Scenarios

- GIVEN ADMIN en institución con datos de asistencia
- WHEN visita `/reportes/asistencia`
- THEN ve KPIs con conteos reales y tabla con filas de asistencia

- GIVEN PROFESOR autenticado
- WHEN visita `/reportes/asistencia`
- THEN ve solo registros donde: `assignment.teacherId = actor.id` OR `group.directorId = actor.id`
- AND no ve registros de otros profesores

- GIVEN usuario sin `reportes.view`
- WHEN visita `/reportes/asistencia`
- THEN recibe 403

---

### Requirement: Export CSV del reporte de asistencia

El sistema DEBE permitir exportar los datos filtrados a CSV cuando el usuario tiene permiso `reportes.export`.

- GIVEN ADMIN con `reportes.export` activo
- WHEN hace click en "Exportar CSV" en `/reportes/asistencia`
- THEN recibe archivo `.csv` con columnas: Fecha, Estudiante, Grupo, Materia, Estado, Observaciones
- AND filas corresponden exactamente a los filtros aplicados

- GIVEN PROFESOR sin `reportes.export`
- WHEN visita `/reportes/asistencia`
- THEN ve la tabla de datos pero NO ve el botón "Exportar CSV"

- GIVEN usuario con filtros activos (ej: `groupId=X`, `dateFrom=2026-05-01`)
- WHEN exporta CSV
- THEN el archivo contiene solo filas que matchean ESOS filtros

**Formato CSV**:
- Encoding UTF-8
- Headers: `Fecha,Estudiante,Documento,Grupo,Materia,Estado,Observaciones`
- Fecha formato: `YYYY-MM-DD`
- Sin filas vacías

---

### Requirement: Paginación y ordenamiento

La tabla de asistencia DEBE mostrar máximo 50 registros por página con navegación.

- GIVEN más de 50 registros para los filtros activos
- WHEN carga `/reportes/asistencia`
- THEN muestra página 1 con 50 registros y controles de paginación
- AND la URL incluye `page=1`

- GIVEN en página 2 de resultados
- WHEN hace click en "Anterior"
- THEN vuelve a página 1 y la URL actualiza a `page=1`

**Ordenamiento**:
- Default: `date` descendente (más reciente primero)
- Click en header de columna reordena ASC/DESC alternadamente
- Parámetro `sort=date&order=desc` en URL

---

### Requirement: Límite de fecha obligatorio

El sistema NO DEBE permitir rangos de fecha mayores a 31 días en el reporte de asistencia.

- GIVEN usuario intenta filtrar con `dateFrom=2026-01-01` y `dateTo=2026-05-16` (>120 días)
- WHEN aplica el filtro
- THEN muestra mensaje: "El rango de fechas no puede exceder 31 días. Ajuste los filtros."
- AND no ejecuta la query

- GIVEN rango válido (≤31 días)
- WHEN aplica filtro
- THEN ejecuta query normalmente

---

## 3. Reporte de Matrículas

### Requirement: Reporte tabular de matrículas con KPIs

El sistema DEBE mostrar una tabla de matrículas con filtros por año escolar, grupo y estado. Incluye KPIs de resumen.

**Filtros obligatorios** (searchParams):
- `schoolYearId` (opcional, default: año escolar activo)
- `groupId` (opcional)
- `status` (opcional: `ACTIVE`, `WITHDRAWN`, `TRANSFERRED`, `PROMOTED`)

**KPIs obligatorios**:
- Total matrículas en año/grupo
- Activas (count y %)
- Retiradas (count y %)
- Transferidas (count y %)
- Promovidas (count y %)

**Scope**: ADMIN, COORDINADOR ven toda la institución; SUPER_ADMIN ve todo el sistema.

#### Scenarios

- GIVEN COORDINADOR autenticado
- WHEN visita `/reportes/matriculas` sin filtros
- THEN ve KPIs y tabla con todas las matrículas de su institución en el año escolar activo

- GIVEN usuario filtra por `status=ACTIVE`
- WHEN aplica filtro
- THEN ve solo matrículas con status `ACTIVE`
- AND KPIs reflejan solo ese subconjunto

- GIVEN SUPER_ADMIN
- WHEN visita `/reportes/matriculas`
- THEN ve matrículas de todas las instituciones
- AND puede filtrar por `institutionId` (propio filtro, no expuesto en UI por defecto)

---

### Requirement: Export CSV del reporte de matrículas

- GIVEN ADMIN o COORDINADOR con `reportes.export`
- WHEN hace click en "Exportar CSV"
- THEN descarga archivo con columnas: Estudiante, Documento, Grupo, Año Escolar, Estado, Fecha Matrícula, Fecha Actualización

**Formato CSV**:
- Encoding UTF-8
- Headers: `Estudiante,Documento,Grupo,Año Escolar,Estado,Fecha Matrícula,Última Actualización`
- Fecha formato: `YYYY-MM-DD`

---

### Requirement: Ordenamiento y paginación

- GIVEN resultados activos
- WHEN hace click en header "Estudiante"
- THEN reordena ASC por nombre de estudiante
- AND URL actualiza `sort=studentName&order=asc`

- GIVEN más de 50 matrículas
- WHEN carga página
- THEN muestra paginación con máximo 50 por página

---

### Requirement: Sin límite de rango de fecha

El reporte de matrículas NO tiene límite de rango de fecha porque opera por estado, no por fecha de movimiento. El filtro principal es `schoolYearId`.

- GIVEN filtros `schoolYearId=2026` y `status=ACTIVE`
- WHEN aplica
- THEN retorna todas las matrículas activas de ese año sin restricción de fecha

---

## 4. Reporte de Asignaciones y Suplencias

### Requirement: Reporte tabular de asignaciones y suplencias

El sistema DEBE mostrar una tabla con asignaciones docentes, destacando suplencias vigentes. Filtros por grupo, materia, estado.

**Filtros obligatorios** (searchParams):
- `groupId` (opcional)
- `subjectId` (opcional)
- `status` (opcional: `ACTIVE`, `ENDED`)
- `includeSubstitutes` (opcional, default: `true`)

**KPIs obligatorios**:
- Total asignaciones activas
- Suplencias vigentes (where `isSubstitute=true` AND `substituteFrom <= today <= substituteTo`)
- Docentes con asignación
- Grupos cubiertos

#### Scenarios

- GIVEN ADMIN autenticado
- WHEN visita `/reportes/asignaciones`
- THEN ve tabla con todas las asignaciones activas de su institución

- GIVEN `includeSubstitutes=false`
- WHEN aplica filtro
- THEN excluye registros donde `isSubstitute=true`

- GIVEN suplencia con `substituteFrom=2026-05-01` y `substituteTo=2026-05-31`
- WHEN hoy es 2026-05-16
- THEN esa suplencia aparece como "vigente" (highlighted en UI)
- AND contribuye al KPI de suplencias vigentes

- GIVEN suplencia con `substituteTo=2026-05-15`
- WHEN hoy es 2026-05-16
- THEN esa suplencia NO aparece como vigente
- AND aún aparece en la lista general si `status=ACTIVE`

---

### Requirement: Export CSV de asignaciones

- GIVEN ADMIN o COORDINADOR con `reportes.export`
- WHEN exporta
- THEN archivo CSV con columnas: Docente, Grupo, Materia, Tipo (Regular/Suplente), Inicio Suplencia, Fin Suplencia, Estado

**Formato CSV**:
- Encoding UTF-8
- Headers: `Docente,Grupo,Materia,Tipo,Inicio Suplencia,Fin Suplencia,Estado`
- Tipo: "Regular" o "Suplente"
- Fechas formato: `YYYY-MM-DD` o vacío si no aplica

---

### Requirement: Ordenamiento y paginación

- GIVEN más de 50 asignaciones
- WHEN carga `/reportes/asignaciones`
- THEN paginación con máximo 50 por página

- GIVEN click en header "Docente"
- THEN ordena ASC por nombre del docente
- AND URL actualiza

---

## 5. Reporte de Auditoría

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
