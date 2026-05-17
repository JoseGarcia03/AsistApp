import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FilterDraftState } from "@/features/reportes/types";
import type { FilterOption } from "@/components/forms/filter-select";

// ─── Helpers ────────────────────────────────────────────────────

const MOCK_GROUP_OPTIONS: FilterOption[] = [
  { value: "g1", label: "Grupo A" },
  { value: "g2", label: "Grupo B" },
];

const DEFAULT_INITIAL: FilterDraftState = {
  dateFrom: "2026-05-01",
  dateTo: "2026-05-16",
  groupId: "g1",
  status: "PRESENT",
};

async function renderBar(props: {
  initialFilters?: FilterDraftState;
  onApply?: (filters: FilterDraftState) => void;
  onClear?: () => void;
  groupOptions?: FilterOption[];
  subjectOptions?: FilterOption[];
  statusOptions?: FilterOption[];
  institutionOptions?: FilterOption[];
  showDateRange?: boolean;
  exportButton?: React.ReactNode;
}) {
  const mod = await import(
    "@/features/reportes/components/report-filters-bar"
  );
  const ReportFiltersBar = mod.default;
  return render(
    <ReportFiltersBar
      initialFilters={props.initialFilters ?? {}}
      onApply={props.onApply ?? vi.fn()}
      onClear={props.onClear ?? vi.fn()}
      groupOptions={props.groupOptions}
      subjectOptions={props.subjectOptions}
      statusOptions={props.statusOptions}
      institutionOptions={props.institutionOptions}
      showDateRange={props.showDateRange}
      exportButton={props.exportButton}
    />,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// ─── Tests ──────────────────────────────────────────────────────

describe("ReportFiltersBar (new API)", () => {
  // ─── Rendering with initial filters ───────────────────────────

  it("renders date pickers showing values from initialFilters", async () => {
    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      showDateRange: true,
    });

    const dateFromBtn = screen.getByRole("button", { name: "Fecha desde" });
    const dateToBtn = screen.getByRole("button", { name: "Fecha hasta" });

    // Date picker buttons show formatted dates
    expect(dateFromBtn).toHaveTextContent(/2026/);
    expect(dateToBtn).toHaveTextContent(/2026/);
  });

  it("renders group select with initial value from initialFilters", async () => {
    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      groupOptions: MOCK_GROUP_OPTIONS,
    });

    // Radix Select trigger renders with aria-label
    const groupTrigger = screen.getByRole("combobox", {
      name: "Filtrar por grupo",
    });
    expect(groupTrigger).toBeInTheDocument();
  });

  // ─── Apply button disabled when not dirty ────────────────────

  it("disables Apply button when draft equals initial filters", async () => {
    const onApply = vi.fn();
    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      onApply,
      showDateRange: true,
    });

    const applyButton = screen.getByRole("button", {
      name: "Aplicar filtros",
    });
    expect(applyButton).toBeDisabled();
  });

  it("disables Apply button when both draft and initial are empty", async () => {
    const onApply = vi.fn();
    await renderBar({
      initialFilters: {},
      onApply,
      showDateRange: true,
    });

    const applyButton = screen.getByRole("button", {
      name: "Aplicar filtros",
    });
    expect(applyButton).toBeDisabled();
  });

  // ─── Apply button enabled when dirty ─────────────────────────

  it("enables Apply button after changing a filter select", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();

    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      onApply,
      groupOptions: MOCK_GROUP_OPTIONS,
      showDateRange: true,
    });

    // Open group select and pick a different option
    const groupTrigger = screen.getByRole("combobox", {
      name: "Filtrar por grupo",
    });
    await user.click(groupTrigger);

    const optionB = screen.getByRole("option", { name: "Grupo B" });
    await user.click(optionB);

    const applyButton = screen.getByRole("button", {
      name: "Aplicar filtros",
    });
    expect(applyButton).toBeEnabled();
  });

  // ─── Apply button calls onApply with draft ────────────────────

  it("calls onApply with full draft when Apply is clicked after change", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();

    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      onApply,
      groupOptions: MOCK_GROUP_OPTIONS,
      showDateRange: true,
    });

    // Change group to make it dirty
    const groupTrigger = screen.getByRole("combobox", {
      name: "Filtrar por grupo",
    });
    await user.click(groupTrigger);
    await user.click(screen.getByRole("option", { name: "Grupo B" }));

    // Click Apply
    const applyButton = screen.getByRole("button", {
      name: "Aplicar filtros",
    });
    await user.click(applyButton);

    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        dateFrom: "2026-05-01",
        dateTo: "2026-05-16",
        groupId: "g2",
        status: "PRESENT",
      }),
    );
  });

  // ─── Clear button ────────────────────────────────────────────

  it("renders Clear button always visible", async () => {
    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      showDateRange: true,
    });

    const clearButton = screen.getByRole("button", { name: "Limpiar" });
    expect(clearButton).toBeInTheDocument();
    expect(clearButton).toBeEnabled();
  });

  it("calls onClear when Clear is clicked", async () => {
    const onClear = vi.fn();
    const user = userEvent.setup();

    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      onClear,
      showDateRange: true,
    });

    const clearButton = screen.getByRole("button", { name: "Limpiar" });
    await user.click(clearButton);

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  // ─── Changing a filter does NOT call onApply ─────────────────

  it("does NOT call onApply when only changing a filter select", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();

    await renderBar({
      initialFilters: DEFAULT_INITIAL,
      onApply,
      groupOptions: MOCK_GROUP_OPTIONS,
      showDateRange: true,
    });

    const groupTrigger = screen.getByRole("combobox", {
      name: "Filtrar por grupo",
    });
    await user.click(groupTrigger);
    await user.click(screen.getByRole("option", { name: "Grupo B" }));

    // onApply should NOT have been called by just changing a filter
    expect(onApply).not.toHaveBeenCalled();
  });

  // ─── Renders without date range ──────────────────────────────

  it("hides date pickers when showDateRange is false", async () => {
    await renderBar({
      initialFilters: {},
      showDateRange: false,
    });

    expect(
      screen.queryByRole("button", { name: "Fecha desde" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Fecha hasta" }),
    ).not.toBeInTheDocument();
  });

  // ─── Renders Apply and Clear buttons when no date range ──────

  it("renders Apply and Clear buttons even when showDateRange is false", async () => {
    await renderBar({
      initialFilters: { groupId: "g1" },
      groupOptions: MOCK_GROUP_OPTIONS,
      showDateRange: false,
    });

    expect(
      screen.getByRole("button", { name: "Aplicar filtros" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Limpiar" }),
    ).toBeInTheDocument();
  });

  // ─── Export button still renders ─────────────────────────────

  it("renders export button when provided", async () => {
    await renderBar({
      initialFilters: {},
      showDateRange: false,
      exportButton: (
        <button type="button" aria-label="Exportar a CSV">
          Exportar CSV
        </button>
      ),
    });

    expect(
      screen.getByRole("button", { name: "Exportar a CSV" }),
    ).toBeInTheDocument();
  });

  // ─── Institution filter renders for SUPER_ADMIN ──────────────

  it("renders institution select when institutionOptions are provided", async () => {
    await renderBar({
      initialFilters: { institutionId: "inst1" },
      institutionOptions: [
        { value: "inst1", label: "Colegio A" },
        { value: "inst2", label: "Colegio B" },
      ],
    });

    expect(
      screen.getByRole("combobox", { name: "Filtrar por institución" }),
    ).toBeInTheDocument();
  });
});
