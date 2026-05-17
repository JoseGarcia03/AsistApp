import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Hoisted mocks ─────────────────────────────────────────────

const mockGetActor = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  enrollment: { count: vi.fn() },
  user: { count: vi.fn() },
  group: { count: vi.fn() },
  assignment: { count: vi.fn() },
  attendance: { count: vi.fn() },
}));
const mockCan = vi.hoisted(() => vi.fn());
const mockInstitutionScope = vi.hoisted(() => vi.fn());

// Mock resolveProfessorScope — hoisted function
const mockResolveProfessorScope = vi.hoisted(() => vi.fn());

vi.mock("@/lib/helpers/require-session", () => ({
  getActor: mockGetActor,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/permissions", () => ({
  can: mockCan,
}));

vi.mock("@/lib/helpers/scope", () => ({
  institutionScope: mockInstitutionScope,
}));

vi.mock("@/features/reportes/utils/professor-scope", () => ({
  resolveProfessorScope: mockResolveProfessorScope,
}));

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

// ─── Tests ──────────────────────────────────────────────────────

describe("getDashboardKpisAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ─── Unauthenticated ─────────────────────────────────────────

  it("returns { success: false } when user is not authenticated", async () => {
    mockGetActor.mockResolvedValue(null);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("No autenticado");
    }
  });

  // ─── No permission ───────────────────────────────────────────

  it("returns { success: false } when user lacks dashboard.view", async () => {
    mockGetActor.mockResolvedValue({
      id: "user1",
      role: "ESTUDIANTE",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(false);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Sin permiso para ver el dashboard");
    }
  });

  // ─── ADMIN role — institution-scoped KPIs ────────────────────

  it("returns 5 KPIs for ADMIN with institution-scoped counts", async () => {
    mockGetActor.mockResolvedValue({
      id: "admin1",
      role: "ADMIN",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({ institutionId: "inst1" });

    // Set up institution-scoped counts for admin
    mockPrisma.enrollment.count.mockResolvedValue(150);
    mockPrisma.user.count.mockResolvedValue(25);
    mockPrisma.group.count.mockResolvedValue(12);
    mockPrisma.assignment.count.mockResolvedValue(60);
    mockPrisma.attendance.count.mockResolvedValue(42);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(5);
      // Check labels and values match admin KPIs
      expect(result.data[0]).toEqual({
        label: "Estudiantes activos",
        value: 150,
        variant: "success",
      });
      expect(result.data[1]).toEqual({
        label: "Docentes activos",
        value: 25,
        variant: "default",
      });
      expect(result.data[2]).toEqual({
        label: "Grupos activos",
        value: 12,
        variant: "default",
      });
      expect(result.data[3]).toEqual({
        label: "Asignaciones activas",
        value: 60,
        variant: "default",
      });
      expect(result.data[4]).toEqual({
        label: "Asistencia hoy",
        value: 42,
        variant: "default",
      });
    }

    // Verify institution scope was called with the full actor
    expect(mockInstitutionScope).toHaveBeenCalledWith({
      id: "admin1",
      role: "ADMIN",
      institutionId: "inst1",
    });
  });

  // ─── SUPER_ADMIN role — no institution restriction ───────────

  it("returns 5 KPIs for SUPER_ADMIN with no institution filter", async () => {
    mockGetActor.mockResolvedValue({
      id: "super1",
      role: "SUPER_ADMIN",
      institutionId: null,
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({});

    mockPrisma.enrollment.count.mockResolvedValue(500);
    mockPrisma.user.count.mockResolvedValue(80);
    mockPrisma.group.count.mockResolvedValue(30);
    mockPrisma.assignment.count.mockResolvedValue(150);
    mockPrisma.attendance.count.mockResolvedValue(200);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(5);
      expect(result.data[0].value).toBe(500);
      expect(result.data[1].value).toBe(80);
      expect(result.data[2].value).toBe(30);
      expect(result.data[3].value).toBe(150);
      expect(result.data[4].value).toBe(200);
    }
  });

  // ─── PROFESOR role — personal-scope KPIs ─────────────────────

  it("returns 3 KPIs for PROFESOR with personal-scope counts", async () => {
    mockGetActor.mockResolvedValue({
      id: "prof1",
      role: "PROFESOR",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({ institutionId: "inst1" });

    // Mock professor scope to return 3 assignment IDs
    mockResolveProfessorScope.mockResolvedValue(["ass1", "ass2", "ass3"]);

    // Professor KPIs
    mockPrisma.assignment.count.mockResolvedValue(8);
    mockPrisma.group.count.mockResolvedValue(2);
    mockPrisma.attendance.count.mockResolvedValue(35);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(3);
      expect(result.data[0]).toEqual({
        label: "Mis asignaciones",
        value: 8,
        variant: "default",
      });
      expect(result.data[1]).toEqual({
        label: "Mis grupos",
        value: 2,
        variant: "default",
      });
      expect(result.data[2]).toEqual({
        label: "Asistencia marcada hoy",
        value: 35,
        variant: "default",
      });
    }

    // Verify resolveProfessorScope was called with correct params
    expect(mockResolveProfessorScope).toHaveBeenCalledWith("prof1", {
      institutionId: "inst1",
    });
  });

  // ─── PROFESOR with no assignments — empty KPIs ───────────────

  it("returns zero-value KPIs when PROFESOR has no assignments", async () => {
    mockGetActor.mockResolvedValue({
      id: "prof2",
      role: "PROFESOR",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({ institutionId: "inst1" });

    // No assignments in scope
    mockResolveProfessorScope.mockResolvedValue([]);

    // Still mock these — they won't be called with empty assignment IDs
    // but the action should short-circuit
    mockPrisma.assignment.count.mockResolvedValue(0);
    mockPrisma.group.count.mockResolvedValue(0);
    mockPrisma.attendance.count.mockResolvedValue(0);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(3);
      expect(result.data[0].value).toBe(0);
      expect(result.data[1].value).toBe(0);
      expect(result.data[2].value).toBe(0);
    }
  });

  // ─── COORDINADOR role — same as ADMIN (institution scope) ────

  it("returns institution-scoped KPIs for COORDINADOR (same as ADMIN)", async () => {
    mockGetActor.mockResolvedValue({
      id: "coord1",
      role: "COORDINADOR",
      institutionId: "inst2",
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({ institutionId: "inst2" });

    mockPrisma.enrollment.count.mockResolvedValue(80);
    mockPrisma.user.count.mockResolvedValue(12);
    mockPrisma.group.count.mockResolvedValue(6);
    mockPrisma.assignment.count.mockResolvedValue(30);
    mockPrisma.attendance.count.mockResolvedValue(20);

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(5);
    }
  });

  // ─── Error handling ──────────────────────────────────────────

  it("returns { success: false } when Prisma throws an error", async () => {
    mockGetActor.mockResolvedValue({
      id: "admin1",
      role: "ADMIN",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);
    mockInstitutionScope.mockReturnValue({ institutionId: "inst1" });

    mockPrisma.enrollment.count.mockRejectedValue(
      new Error("Database connection failed"),
    );

    const { getDashboardKpisAction } = await import(
      "@/features/dashboard/actions/get-dashboard-kpis"
    );

    const result = await getDashboardKpisAction();

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Database connection failed");
    }
  });
});
