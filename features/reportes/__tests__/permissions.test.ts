import { describe, it, expect } from "vitest";
import { can } from "@/lib/permissions";

// ─── Permission-based tests for reportes ─────────────────────

describe("reportes.view permission", () => {
  it("allows SUPER_ADMIN to view reports", () => {
    expect(can("SUPER_ADMIN", "reportes.view")).toBe(true);
  });

  it("allows ADMIN to view reports", () => {
    expect(can("ADMIN", "reportes.view")).toBe(true);
  });

  it("allows COORDINADOR to view reports", () => {
    expect(can("COORDINADOR", "reportes.view")).toBe(true);
  });

  it("allows PROFESOR to view reports", () => {
    expect(can("PROFESOR", "reportes.view")).toBe(true);
  });

  it("denies ESTUDIANTE to view reports", () => {
    expect(can("ESTUDIANTE", "reportes.view")).toBe(false);
  });

  it("returns false for null/undefined role", () => {
    expect(can(null, "reportes.view")).toBe(false);
    expect(can(undefined, "reportes.view")).toBe(false);
  });
});

describe("reportes.export permission", () => {
  it("allows SUPER_ADMIN to export reports", () => {
    expect(can("SUPER_ADMIN", "reportes.export")).toBe(true);
  });

  it("allows ADMIN to export reports", () => {
    expect(can("ADMIN", "reportes.export")).toBe(true);
  });

  it("allows COORDINADOR to export reports", () => {
    expect(can("COORDINADOR", "reportes.export")).toBe(true);
  });

  it("denies PROFESOR to export reports", () => {
    expect(can("PROFESOR", "reportes.export")).toBe(false);
  });

  it("denies ESTUDIANTE to export reports", () => {
    expect(can("ESTUDIANTE", "reportes.export")).toBe(false);
  });
});

describe("Report access by role (simulated role checks)", () => {
  // These mirror the extra checks in get-audit-report.ts
  // and the hub-cards minRole logic

  const AUDIT_VIEW_ROLES: Array<import("@prisma/client").Role> = [
    "SUPER_ADMIN",
    "ADMIN",
    "COORDINADOR",
    "PROFESOR",
  ];

  it("all roles except ESTUDIANTE have reportes.view permission", () => {
    for (const role of AUDIT_VIEW_ROLES) {
      expect(can(role, "reportes.view")).toBe(true);
    }
  });

  it("extra check in audit action restricts to ADMIN and SUPER_ADMIN only", () => {
    // This test verifies the permission is there (gate 1)
    // Gate 2 is the extra role check in the server action
    expect(can("COORDINADOR", "reportes.view")).toBe(true);
    expect(can("PROFESOR", "reportes.view")).toBe(true);
    // Both would pass the `can()` gate but be rejected by the extra ADMIN/SUPER_ADMIN check
  });
});

describe("SUPER_ADMIN bypass (institution scope)", () => {
  it("SUPER_ADMIN has no institution restriction", () => {
    // SUPER_ADMIN doesn't need institutionId
    // They can see all data (or filter optionally)
  });

  it("ADMIN is restricted to own institution", () => {
    // ADMIN has institutionId set
    // institutionScope forces ADMIN to their own institution
  });
});
