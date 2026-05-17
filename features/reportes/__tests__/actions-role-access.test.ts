import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Mock getActor ──────────────────────────────────────────

const mockGetActor = vi.hoisted(() => vi.fn());
const mockPrisma = vi.hoisted(() => ({
  assignment: {
    count: vi.fn(),
    findMany: vi.fn(),
    groupBy: vi.fn(),
  },
  auditLog: {
    count: vi.fn(),
    findMany: vi.fn(),
    groupBy: vi.fn(),
  },
}));
const mockCan = vi.hoisted(() => vi.fn());

vi.mock("@/lib/helpers/require-session", () => ({
  getActor: mockGetActor,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

vi.mock("@/lib/permissions", () => ({
  can: mockCan,
}));

vi.mock("server-only", () => ({}));

// Mock next/cache revalidatePath
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

// ─── Tests for role-based access in report actions ─────

describe("getAssignmentReportAction - role access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error when not authenticated", async () => {
    mockGetActor.mockResolvedValue(null);

    const { getAssignmentReportAction } = await import(
      "@/features/reportes/actions/get-assignment-report"
    );

    const result = await getAssignmentReportAction({ page: 1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("No autenticado");
    }
  });

  it("returns error when user lacks reportes.view", async () => {
    mockGetActor.mockResolvedValue({
      id: "user1",
      role: "ESTUDIANTE",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(false);

    const { getAssignmentReportAction } = await import(
      "@/features/reportes/actions/get-assignment-report"
    );

    const result = await getAssignmentReportAction({ page: 1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Sin permiso para ver reportes");
    }
  });
});

describe("getAuditReportAction - role access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns error for COORDINADOR role", async () => {
    mockGetActor.mockResolvedValue({
      id: "coord1",
      role: "COORDINADOR",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);

    const { getAuditReportAction } = await import(
      "@/features/reportes/actions/get-audit-report"
    );

    const result = await getAuditReportAction({ page: 1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe(
        "No tienes acceso al reporte de auditoría",
      );
    }
  });

  it("returns error for PROFESOR role", async () => {
    mockGetActor.mockResolvedValue({
      id: "prof1",
      role: "PROFESOR",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);

    const { getAuditReportAction } = await import(
      "@/features/reportes/actions/get-audit-report"
    );

    const result = await getAuditReportAction({ page: 1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe(
        "No tienes acceso al reporte de auditoría",
      );
    }
  });

  it("allows ADMIN role to proceed", async () => {
    mockGetActor.mockResolvedValue({
      id: "admin1",
      role: "ADMIN",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(true);
    // Mock prisma to return empty data
    mockPrisma.auditLog.groupBy.mockResolvedValue([]);
    mockPrisma.auditLog.count.mockResolvedValue(0);
    mockPrisma.auditLog.findMany.mockResolvedValue([]);

    const { getAuditReportAction } = await import(
      "@/features/reportes/actions/get-audit-report"
    );

    const result = await getAuditReportAction({ page: 1 });

    expect(result.success).toBe(true);
  });

  it("allows SUPER_ADMIN role to proceed", async () => {
    mockGetActor.mockResolvedValue({
      id: "super1",
      role: "SUPER_ADMIN",
      institutionId: null,
    });
    mockCan.mockReturnValue(true);
    mockPrisma.auditLog.groupBy.mockResolvedValue([]);
    mockPrisma.auditLog.count.mockResolvedValue(0);
    mockPrisma.auditLog.findMany.mockResolvedValue([]);

    const { getAuditReportAction } = await import(
      "@/features/reportes/actions/get-audit-report"
    );

    const result = await getAuditReportAction({ page: 1 });

    expect(result.success).toBe(true);
  });
});

describe("export actions - role access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("export-assignment returns error for PROFESOR (no reportes.export)", async () => {
    mockGetActor.mockResolvedValue({
      id: "prof1",
      role: "PROFESOR",
      institutionId: "inst1",
    });
    mockCan.mockReturnValue(false);

    const { exportAssignmentCsvAction } = await import(
      "@/features/reportes/actions/export-assignment-csv"
    );

    const result = await exportAssignmentCsvAction({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Sin permiso para exportar reportes");
    }
  });

  it("export-audit returns error for COORDINADOR (extra role check)", async () => {
    mockGetActor.mockResolvedValue({
      id: "coord1",
      role: "COORDINADOR",
      institutionId: "inst1",
    });
    // mock reportes.export to pass, but extra check should fail
    mockCan.mockReturnValue(true);

    const { exportAuditCsvAction } = await import(
      "@/features/reportes/actions/export-audit-csv"
    );

    const result = await exportAuditCsvAction({});

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe(
        "No tienes acceso al reporte de auditoría",
      );
    }
  });
});
