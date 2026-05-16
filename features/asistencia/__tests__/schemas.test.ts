import { describe, it, expect } from "vitest";
import {
  registerAttendanceSchema,
  bulkMarkPresentSchema,
  editAttendanceSchema,
  getAttendanceSheetSchema,
} from "../schemas";

const validObjectId = "507f1f77bcf86cd799439011";
const today = new Date("2026-05-16");

describe("registerAttendanceSchema", () => {
  it("accepts valid input with all fields", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: today,
      status: "PRESENT",
    });
    expect(result.success).toBe(true);
  });

  it("accepts valid input with observation", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: today,
      status: "ABSENT",
      observation: "Sin aviso",
    });
    expect(result.success).toBe(true);
  });

  it("accepts string ISO date and normalizes it to local midnight", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: "2026-05-16",
      status: "PRESENT",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      const d = result.data.date;
      expect(d.getFullYear()).toBe(2026);
      expect(d.getMonth()).toBe(4); // 0-indexed: May = 4
      expect(d.getDate()).toBe(16);
      expect(d.getHours()).toBe(0);
      expect(d.getMinutes()).toBe(0);
    }
  });

  it("rejects missing assignmentId", () => {
    const result = registerAttendanceSchema.safeParse({
      studentId: validObjectId,
      date: today,
      status: "PRESENT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing status", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: today,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid assignmentId format", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: "not-an-object-id",
      studentId: validObjectId,
      date: today,
      status: "PRESENT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid status value", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: today,
      status: "INVALID_STATUS",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all valid AttendanceStatus values", () => {
    const validStatuses = ["PRESENT", "ABSENT", "LATE", "JUSTIFIED", "UNAUTHORIZED"];
    for (const status of validStatuses) {
      const result = registerAttendanceSchema.safeParse({
        assignmentId: validObjectId,
        studentId: validObjectId,
        date: today,
        status,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects observation exceeding 500 chars", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: today,
      status: "ABSENT",
      observation: "x".repeat(501),
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid date string", () => {
    const result = registerAttendanceSchema.safeParse({
      assignmentId: validObjectId,
      studentId: validObjectId,
      date: "not-a-date",
      status: "PRESENT",
    });
    expect(result.success).toBe(false);
  });
});

describe("bulkMarkPresentSchema", () => {
  it("accepts valid input", () => {
    const result = bulkMarkPresentSchema.safeParse({
      assignmentId: validObjectId,
      date: today,
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing assignmentId", () => {
    const result = bulkMarkPresentSchema.safeParse({
      date: today,
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing date", () => {
    const result = bulkMarkPresentSchema.safeParse({
      assignmentId: validObjectId,
    });
    expect(result.success).toBe(false);
  });

  it("accepts string ISO date", () => {
    const result = bulkMarkPresentSchema.safeParse({
      assignmentId: validObjectId,
      date: "2026-05-16",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid assignmentId format", () => {
    const result = bulkMarkPresentSchema.safeParse({
      assignmentId: "bad",
      date: today,
    });
    expect(result.success).toBe(false);
  });
});

describe("editAttendanceSchema", () => {
  it("accepts valid input with editReason", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "PRESENT",
      editReason: "Error en la carga inicial",
    });
    expect(result.success).toBe(true);
  });

  it("accepts valid input without editReason", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "ABSENT",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid recordId", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: "bad-id",
      status: "PRESENT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing status", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid status", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "NONEXISTENT",
    });
    expect(result.success).toBe(false);
  });

  it("rejects editReason shorter than 10 chars", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "ABSENT",
      editReason: "Corto",
    });
    expect(result.success).toBe(false);
  });

  it("accepts editReason with exactly 10 chars", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "ABSENT",
      editReason: "1234567890",
    });
    expect(result.success).toBe(true);
  });

  it("accepts observation with editReason", () => {
    const result = editAttendanceSchema.safeParse({
      recordId: validObjectId,
      status: "LATE",
      observation: "Llegó tarde",
      editReason: "El alumno avisó con antelación",
    });
    expect(result.success).toBe(true);
  });
});

describe("getAttendanceSheetSchema", () => {
  it("accepts valid input", () => {
    const result = getAttendanceSheetSchema.safeParse({
      assignmentId: validObjectId,
      date: today,
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing assignmentId", () => {
    const result = getAttendanceSheetSchema.safeParse({
      date: today,
    });
    expect(result.success).toBe(false);
  });

  it("rejects missing date", () => {
    const result = getAttendanceSheetSchema.safeParse({
      assignmentId: validObjectId,
    });
    expect(result.success).toBe(false);
  });

  it("accepts string ISO date", () => {
    const result = getAttendanceSheetSchema.safeParse({
      assignmentId: validObjectId,
      date: "2026-05-16",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid assignmentId", () => {
    const result = getAttendanceSheetSchema.safeParse({
      assignmentId: "foo",
      date: today,
    });
    expect(result.success).toBe(false);
  });
});
