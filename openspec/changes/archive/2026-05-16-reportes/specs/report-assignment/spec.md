# Delta for report-assignment

## ADDED Requirements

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