import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AsistenciaEditDialog from "../components/asistencia-edit-dialog";

// ─── Mocks ───────────────────────────────────────────────────

const mockEditAttendance = vi.fn();
vi.mock("../actions/edit-attendance", () => ({
  editAttendanceAction: (...args: unknown[]) => mockEditAttendance(...args),
}));

const mockToast = vi.fn();
vi.mock("@/lib/helpers/feedback-toast", () => ({
  feedback: {
    success: (...args: unknown[]) => mockToast(...args),
    error: (...args: unknown[]) => mockToast(...args),
  },
}));

vi.mock("@/lib/hooks/use-dialog-param", () => ({
  useDialogParam: () => ({
    isOpen: true,
    value: "record-123",
    open: vi.fn(),
    close: vi.fn(),
    setOpen: vi.fn(),
  }),
}));

beforeEach(() => vi.clearAllMocks());
afterEach(() => cleanup());

describe("AsistenciaEditDialog", () => {
  // ─── Rendering ───────────────────────────────────────────

  it("renders dialog when open with correct title", () => {
    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation="Test obs"
      />,
    );

    expect(screen.getByText("Editar registro de asistencia")).toBeInTheDocument();
  });

  it("shows current status and observation", () => {
    render(
      <AsistenciaEditDialog
        currentStatus="LATE"
        currentObservation="Llegó tarde"
      />,
    );

    expect(screen.getByText("Llegó tarde")).toBeInTheDocument();
  });

  // ─── Status selector ─────────────────────────────────────

  it("renders status chips for selection", () => {
    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    expect(screen.getByRole("button", { name: "Asistió" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No asistió" })).toBeInTheDocument();
  });

  // ─── Edit reason field ───────────────────────────────────

  it("has an editReason textarea", () => {
    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    expect(
      screen.getByPlaceholderText("Motivo de la edición (mín. 10 caracteres)"),
    ).toBeInTheDocument();
  });

  // ─── Submit ──────────────────────────────────────────────

  it("calls editAttendanceAction on form submit with correct data", async () => {
    mockEditAttendance.mockResolvedValue({ success: true });
    const user = userEvent.setup();

    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    // Select a different status
    await user.click(screen.getByRole("button", { name: "No asistió" }));

    // Type edit reason
    const reasonInput = screen.getByPlaceholderText(
      "Motivo de la edición (mín. 10 caracteres)",
    );
    await user.type(reasonInput, "Error en el registro original, estudiante sí asistió");

    // Submit
    await user.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(mockEditAttendance).toHaveBeenCalledWith({
        recordId: "record-123",
        status: "ABSENT",
        observation: null,
        editReason:
          "Error en el registro original, estudiante sí asistió",
      });
    });
  });

  // ─── Validation ──────────────────────────────────────────

  it("shows error when editReason is too short", async () => {
    mockEditAttendance.mockResolvedValue({ success: true });
    const user = userEvent.setup();

    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    const reasonInput = screen.getByPlaceholderText(
      "Motivo de la edición (mín. 10 caracteres)",
    );
    await user.type(reasonInput, "corto");

    await user.click(screen.getByRole("button", { name: /guardar/i }));

    // Should show validation error without calling the action
    expect(
      screen.getByText(/al menos 10 caracteres/i),
    ).toBeInTheDocument();
    expect(mockEditAttendance).not.toHaveBeenCalled();
  });

  // ─── Loading state ───────────────────────────────────────

  it("disables submit button while saving", async () => {
    // Make the action never resolve to keep loading state
    mockEditAttendance.mockImplementation(
      () => new Promise(() => {}), // never resolves
    );
    const user = userEvent.setup();

    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    const reasonInput = screen.getByPlaceholderText(
      "Motivo de la edición (mín. 10 caracteres)",
    );
    await user.type(reasonInput, "Motivo suficientemente largo para pasar validación");

    const submitBtn = screen.getByRole("button", { name: /guardar/i });
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
  });

  // ─── Server error ────────────────────────────────────────

  it("shows server error message when action fails", async () => {
    mockEditAttendance.mockResolvedValue({
      success: false,
      error: "Año escolar cerrado",
    });
    const user = userEvent.setup();

    render(
      <AsistenciaEditDialog
        currentStatus="PRESENT"
        currentObservation={null}
      />,
    );

    const reasonInput = screen.getByPlaceholderText(
      "Motivo de la edición (mín. 10 caracteres)",
    );
    await user.type(reasonInput, "Motivo suficientemente largo para pasar validación");
    await user.click(screen.getByRole("button", { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.getByText("Año escolar cerrado")).toBeInTheDocument();
    });
  });
});
