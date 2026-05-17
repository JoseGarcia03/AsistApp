# Delta for report-attendance

## ADDED Requirements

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

### Requirement: Profundo de fecha obligatorio

El sistema NO DEBE permitir rangos de fecha mayores a 31 días en el reporte de asistencia sin confirmación explícita.

- GIVEN usuario intenta filtrar con `dateFrom=2026-01-01` y `dateTo=2026-05-16` (>120 días)
- WHEN aplica el filtro
- THEN muestra mensaje: "El rango de fechas no puede exceder 31 días. Ajuste los filtros."
- AND no ejecuta la query

- GIVEN rango válido (≤31 días)
- WHEN aplica filtro
- THEN ejecuta query normalmente