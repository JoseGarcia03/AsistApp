import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import AsistenciaEmptyState from "../components/asistencia-empty-state";

afterEach(() => cleanup());

describe("AsistenciaEmptyState", () => {
  it('shows "No hay asignaciones" message for no-assignments variant', () => {
    render(<AsistenciaEmptyState variant="no-assignments" />);
    expect(
      screen.getByText("No hay asignaciones para hoy"),
    ).toBeInTheDocument();
  });

  it('shows "No hay alumnos" message for no-students variant', () => {
    render(<AsistenciaEmptyState variant="no-students" />);
    expect(
      screen.getByText("No hay alumnos en este grupo"),
    ).toBeInTheDocument();
  });

  it('shows "No hay registros" message for no-records variant', () => {
    render(<AsistenciaEmptyState variant="no-records" />);
    expect(
      screen.getByText("No hay registros de asistencia para esta fecha"),
    ).toBeInTheDocument();
  });

  it("supports custom description override", () => {
    render(
      <AsistenciaEmptyState
        variant="no-assignments"
        description="Prueba de descripción personalizada"
      />,
    );
    expect(
      screen.getByText("Prueba de descripción personalizada"),
    ).toBeInTheDocument();
  });
});
