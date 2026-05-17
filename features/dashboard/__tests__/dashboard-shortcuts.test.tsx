import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { Role } from "@prisma/client";

// ─── Hoisted mocks ─────────────────────────────────────────────

const mockCan = vi.hoisted(() => vi.fn());

vi.mock("@/lib/permissions", () => ({
  can: mockCan,
}));

// Next.js Link mock — renders as <a>
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className} {...props}>
      {children}
    </a>
  ),
}));

// ─── Helpers ────────────────────────────────────────────────────

/** Mock can() to return true only for specific permissions */
function mockPermissions(permissions: string[]) {
  mockCan.mockImplementation(
    (_role: unknown, permission: string) => permissions.includes(permission),
  );
}

function mockAllPermissionsFalse() {
  mockCan.mockReturnValue(false);
}

function renderShortcuts(role: Role) {
  // Dynamic import to trigger module-level code after mocks are set up
  return import("@/features/dashboard/components/dashboard-shortcuts").then(
    (mod) => {
      const DashboardShortcuts = mod.default;
      return render(<DashboardShortcuts role={role} />);
    },
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

// ─── Tests ──────────────────────────────────────────────────────

describe("DashboardShortcuts", () => {
  // ─── ADMIN sees all 4 shortcuts ──────────────────────────────

  it("ADMIN sees 4 shortcut cards (Asistencia, Reportes, Alumnos, Grupos)", async () => {
    mockPermissions([
      "asistencia.view",
      "reportes.view",
      "alumnos.view",
      "grupos.view",
    ]);

    await renderShortcuts("ADMIN");

    expect(screen.getByText("Marcar asistencia")).toBeInTheDocument();
    expect(screen.getByText("Ver reportes")).toBeInTheDocument();
    expect(screen.getByText("Gestionar alumnos")).toBeInTheDocument();
    expect(screen.getByText("Gestionar grupos")).toBeInTheDocument();

    // Verify correct hrefs
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links[0]).toHaveAttribute("href", "/asistencia");
    expect(links[1]).toHaveAttribute("href", "/reportes");
    expect(links[2]).toHaveAttribute("href", "/alumnos");
    expect(links[3]).toHaveAttribute("href", "/grupos");
  });

  // ─── COORDINADOR sees all 4 shortcuts ─────────────────────────

  it("COORDINADOR sees 4 shortcut cards", async () => {
    mockPermissions([
      "asistencia.view",
      "reportes.view",
      "alumnos.view",
      "grupos.view",
    ]);

    await renderShortcuts("COORDINADOR");

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(4);
  });

  // ─── SUPER_ADMIN sees all 4 shortcuts ─────────────────────────

  it("SUPER_ADMIN sees 4 shortcut cards", async () => {
    mockPermissions([
      "asistencia.view",
      "reportes.view",
      "alumnos.view",
      "grupos.view",
    ]);

    await renderShortcuts("SUPER_ADMIN");

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(4);
  });

  // ─── PROFESOR sees only Asistencia + Reportes ─────────────────

  it("PROFESOR sees only 2 shortcuts (Asistencia, Reportes)", async () => {
    mockPermissions(["asistencia.view", "reportes.view"]);

    await renderShortcuts("PROFESOR");

    expect(screen.getByText("Marcar asistencia")).toBeInTheDocument();
    expect(screen.getByText("Ver reportes")).toBeInTheDocument();
    expect(screen.queryByText("Gestionar alumnos")).not.toBeInTheDocument();
    expect(screen.queryByText("Gestionar grupos")).not.toBeInTheDocument();

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
  });

  // ─── Empty state when no permissions ─────────────────────────

  it("shows empty state when user has no shortcut permissions", async () => {
    mockAllPermissionsFalse();

    await renderShortcuts("ESTUDIANTE");

    expect(
      screen.getByText("No hay accesos rápidos disponibles para tu rol."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  // ─── Partial permissions (e.g., only Alumnos) ────────────────

  it("renders only the cards corresponding to granted permissions", async () => {
    mockPermissions(["alumnos.view", "grupos.view"]);

    await renderShortcuts("COORDINADOR");

    expect(screen.queryByText("Marcar asistencia")).not.toBeInTheDocument();
    expect(screen.queryByText("Ver reportes")).not.toBeInTheDocument();
    expect(screen.getByText("Gestionar alumnos")).toBeInTheDocument();
    expect(screen.getByText("Gestionar grupos")).toBeInTheDocument();

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(2);
  });

  // ─── Cards have descriptive text ─────────────────────────────

  it("each card shows a description below the title", async () => {
    mockPermissions([
      "asistencia.view",
      "reportes.view",
      "alumnos.view",
      "grupos.view",
    ]);

    await renderShortcuts("ADMIN");

    // Asistencia description
    expect(
      screen.getByText(/Registra la asistencia diaria de tus grupos/i),
    ).toBeInTheDocument();
    // Reportes description
    expect(
      screen.getByText(/Accede a reportes detallados de asistencia/i),
    ).toBeInTheDocument();
    // Alumnos description
    expect(
      screen.getByText(/Administra los estudiantes de la institución/i),
    ).toBeInTheDocument();
    // Grupos description
    expect(
      screen.getByText(/Administra los grupos y cursos/i),
    ).toBeInTheDocument();
  });

  // ─── Touch targets: cards are minimum 44px ───────────────────

  it("cards have minimum 44x44px touch targets", async () => {
    mockPermissions(["asistencia.view"]);

    const { container } = await renderShortcuts("PROFESOR");

    const card = container.querySelector("a");
    expect(card).not.toBeNull();
    // Card should have padding that ensures the interactive area
    // The card itself is the entire link — the min-height class
    // ensures touch target compliance
    expect(card!.className).toMatch(/min-h-\[44px\]/);
  });

  // ─── Responsive grid classes ─────────────────────────────────

  it("grid container has responsive classes", async () => {
    mockPermissions([
      "asistencia.view",
      "reportes.view",
      "alumnos.view",
      "grupos.view",
    ]);

    const { container } = await renderShortcuts("ADMIN");

    const grid = container.firstChild as HTMLElement;
    expect(grid).not.toBeNull();
    expect(grid.className).toContain("grid");
    // Responsive: 1 col mobile, 2 cols tablet, 4 cols desktop
    expect(grid.className).toMatch(/grid-cols-1/);
    expect(grid.className).toMatch(/sm:grid-cols-2/);
    expect(grid.className).toMatch(/lg:grid-cols-4/);
  });
});
