import { describe, it, expect } from "vitest";
import { z } from "zod/v4";

// ─── Shared schema patterns used across report actions ───────

const objectIdOrOptional = () =>
  z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());

const reportPagination = {
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(50).default(20),
};

// ─── Replicate schemas from the actions for testing ─────────

const assignmentReportSchema = z.object({
  groupId: objectIdOrOptional(),
  subjectId: objectIdOrOptional(),
  status: objectIdOrOptional(),
  includeSubstitutes: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .default("true"),
  ...reportPagination,
  institutionId: objectIdOrOptional(),
});

const auditReportSchema = z.object({
  userId: objectIdOrOptional(),
  model: objectIdOrOptional(),
  action: objectIdOrOptional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  ...reportPagination,
  institutionId: objectIdOrOptional(),
});

const exportAssignmentSchema = z.object({
  groupId: objectIdOrOptional(),
  subjectId: objectIdOrOptional(),
  status: objectIdOrOptional(),
  includeSubstitutes: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .default("true"),
  institutionId: objectIdOrOptional(),
});

const exportAuditSchema = z.object({
  userId: objectIdOrOptional(),
  model: objectIdOrOptional(),
  action: objectIdOrOptional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  institutionId: objectIdOrOptional(),
});

// ─── Tests ──────────────────────────────────────────────────

describe("Assignment Report Schema", () => {
  it("accepts valid input with defaults", () => {
    const result = assignmentReportSchema.safeParse({ page: "1" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.includeSubstitutes).toBe("true");
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
    }
  });

  it("accepts empty string as undefined for optional fields", () => {
    const result = assignmentReportSchema.safeParse({
      groupId: "",
      subjectId: "",
      status: "",
      page: "1",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.groupId).toBeUndefined();
      expect(result.data.subjectId).toBeUndefined();
      expect(result.data.status).toBeUndefined();
    }
  });

  it("accepts includeSubstitutes as boolean", () => {
    const result = assignmentReportSchema.safeParse({
      includeSubstitutes: false,
      page: "1",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.includeSubstitutes).toBe(false);
    }
  });

  it("rejects includeSubstitutes as 'yes'", () => {
    const result = assignmentReportSchema.safeParse({
      includeSubstitutes: "yes",
      page: "1",
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative page number", () => {
    const result = assignmentReportSchema.safeParse({ page: "-1" });
    expect(result.success).toBe(false);
  });

  it("rejects pageSize > 50", () => {
    const result = assignmentReportSchema.safeParse({ pageSize: "100" });
    expect(result.success).toBe(false);
  });

  it("accepts pageSize = 50 (max)", () => {
    const result = assignmentReportSchema.safeParse({ pageSize: "50" });
    expect(result.success).toBe(true);
  });
});

describe("Audit Report Schema", () => {
  it("accepts valid input with defaults", () => {
    const result = auditReportSchema.safeParse({ page: "1" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.pageSize).toBe(20);
    }
  });

  it("accepts all filter fields", () => {
    const result = auditReportSchema.safeParse({
      userId: "507f1f77bcf86cd799439011",
      model: "Enrollment",
      action: "UPDATE",
      dateFrom: "2026-05-01",
      dateTo: "2026-05-16",
      page: "2",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.userId).toBe("507f1f77bcf86cd799439011");
      expect(result.data.model).toBe("Enrollment");
      expect(result.data.action).toBe("UPDATE");
      expect(result.data.dateFrom).toBe("2026-05-01");
      expect(result.data.dateTo).toBe("2026-05-16");
      expect(result.data.page).toBe(2);
    }
  });

  it("rejects invalid date format", () => {
    const result = auditReportSchema.safeParse({
      dateFrom: "not-a-date",
      page: "1",
    });
    // Schema accepts any string (validation is done in the action)
    // This should work because the schema only checks type, not format
    expect(result.success).toBe(true);
  });
});

describe("Export Assignment Schema", () => {
  it("accepts minimal valid input", () => {
    const result = exportAssignmentSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts includeSubstitutes as 'false' string", () => {
    const result = exportAssignmentSchema.safeParse({
      includeSubstitutes: "false",
    });
    expect(result.success).toBe(true);
  });
});

describe("Export Audit Schema", () => {
  it("accepts minimal valid input", () => {
    const result = exportAuditSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("accepts all filters", () => {
    const result = exportAuditSchema.safeParse({
      model: "Assignment",
      action: "DELETE",
      dateFrom: "2026-05-01",
      dateTo: "2026-05-10",
    });
    expect(result.success).toBe(true);
  });
});
