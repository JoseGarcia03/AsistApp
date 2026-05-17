# Delta for report-enrollment

## ADDED Requirements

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