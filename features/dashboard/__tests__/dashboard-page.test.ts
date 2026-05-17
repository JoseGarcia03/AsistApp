import { describe, it, expect, vi } from "vitest";

// ─── Hoisted mocks ─────────────────────────────────────────────

const mockGetSession = vi.hoisted(() => vi.fn());
const mockCan = vi.hoisted(() => vi.fn());

vi.mock("@/lib/auth/server", () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}));

vi.mock("@/lib/permissions", () => ({
  can: mockCan,
}));

vi.mock("@/features/dashboard/actions/get-dashboard-kpis", () => ({
  getDashboardKpisAction: vi.fn().mockResolvedValue({
    success: true,
    data: [
      { label: "Estudiantes activos", value: 150, variant: "success" },
      { label: "Docentes activos", value: 25, variant: "default" },
    ],
  }),
}));

vi.mock("@/features/dashboard/components/dashboard-shortcuts", () => ({
  default: ({ role }: { role: string }) => `Shortcuts-${role}`,
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(() => new Headers()),
}));

// ─── Tests ──────────────────────────────────────────────────────

describe("DashboardPage", () => {
  it("module has a default export (page component)", async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: "admin1",
        role: "ADMIN",
        institutionId: "inst1",
      },
    });
    mockCan.mockReturnValue(true);

    const mod = await import("@/app/(dashboard)/dashboard/page");

    expect(mod.default).toBeDefined();
    expect(typeof mod.default).toBe("function");
  });

  it("exported metadata has correct title", async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: "admin1",
        role: "ADMIN",
        institutionId: "inst1",
      },
    });
    mockCan.mockReturnValue(true);

    const mod = await import("@/app/(dashboard)/dashboard/page");

    expect(mod.metadata).toBeDefined();
    expect(mod.metadata.title).toBe("Panel de Control");
    expect(mod.metadata.description).toBeDefined();
  });
});
