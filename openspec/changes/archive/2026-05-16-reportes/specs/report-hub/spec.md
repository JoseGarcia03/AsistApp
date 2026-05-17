# Delta for report-hub

## ADDED Requirements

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