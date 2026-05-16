import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AsistenciaStatusChip from "../components/asistencia-status-chip";

afterEach(() => cleanup());

// ─── Helpers ────────────────────────────────────────────────

const STATUS_LABELS: Record<string, string> = {
  PRESENT: "Asistió",
  ABSENT: "No asistió",
  LATE: "Retardo",
  JUSTIFIED: "Justificado",
  UNAUTHORIZED: "No autorizada",
};

describe("AsistenciaStatusChip", () => {
  // ─── Rendering: labels ───────────────────────────────────

  it.each([
    ["PRESENT", "Asistió"],
    ["ABSENT", "No asistió"],
    ["LATE", "Retardo"],
    ["JUSTIFIED", "Justificado"],
    ["UNAUTHORIZED", "No autorizada"],
  ] as const)("renders %s with label '%s'", (status, label) => {
    render(
      <AsistenciaStatusChip
        status={status}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  // ─── Selected state ─────────────────────────────────────

  it("shows selected state with different styling", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="PRESENT"
        onSelect={vi.fn()}
        selected
      />,
    );
    const chip = container.firstChild as HTMLElement;
    // Selected chips should have a more prominent style
    expect(chip.className).toContain("ring");
  });

  it("does not have ring when not selected", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="PRESENT"
        onSelect={vi.fn()}
        selected={false}
      />,
    );
    const chip = container.firstChild as HTMLElement;
    expect(chip.className).not.toContain("ring");
  });

  // ─── Click behavior ─────────────────────────────────────

  it("calls onSelect with the status when clicked", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <AsistenciaStatusChip
        status="ABSENT"
        onSelect={onSelect}
      />,
    );

    await user.click(screen.getByRole("button", { name: "No asistió" }));
    expect(onSelect).toHaveBeenCalledWith("ABSENT");
  });

  // ─── Disabled state ─────────────────────────────────────

  it("does not call onSelect when disabled", async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    render(
      <AsistenciaStatusChip
        status="JUSTIFIED"
        onSelect={onSelect}
        disabled
      />,
    );

    await user.click(screen.getByRole("button", { name: "Justificado" }));
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("has disabled styling when disabled", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="LATE"
        onSelect={vi.fn()}
        disabled
      />,
    );
    const chip = container.firstChild as HTMLElement;
    expect(chip.className).toContain("opacity-50");
    expect(chip.className).toContain("cursor-not-allowed");
  });

  // ─── Size variants ──────────────────────────────────────

  it("renders sm size with compact styling", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="PRESENT"
        onSelect={vi.fn()}
        size="sm"
      />,
    );
    const chip = container.firstChild as HTMLElement;
    expect(chip.className).toContain("min-h-[32px]");
  });

  it("renders md size with larger styling", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="PRESENT"
        onSelect={vi.fn()}
        size="md"
      />,
    );
    const chip = container.firstChild as HTMLElement;
    expect(chip.className).toContain("text-sm");
  });

  // ─── Touch target ───────────────────────────────────────

  it("has minimum touch target of 44px via CSS class", () => {
    const { container } = render(
      <AsistenciaStatusChip
        status="PRESENT"
        onSelect={vi.fn()}
      />,
    );
    const chip = container.firstChild as HTMLElement;
    expect(chip.className).toContain("min-h-[44px]");
  });

  // ─── No status (muted state) ────────────────────────────

  it("renders muted dash when no status provided", () => {
    render(
      <AsistenciaStatusChip
        status={null}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
