import { describe, it, expect } from "vitest";
import type { FilterDraftState } from "@/features/reportes/types";

describe("FilterDraftState (type)", () => {
  it("is a usable type that accepts optional string fields", () => {
    const draft: FilterDraftState = {
      dateFrom: "2026-05-01",
      dateTo: "2026-05-16",
      groupId: "g1",
      subjectId: "s1",
      status: "PRESENT",
      institutionId: "inst1",
      model: "Attendance",
      action: "CREATE",
      userId: "u1",
      schoolYearId: "sy1",
      includeSubstitutes: "true",
    };

    expect(draft.dateFrom).toBe("2026-05-01");
    expect(draft.dateTo).toBe("2026-05-16");
    expect(draft.groupId).toBe("g1");
    expect(draft.subjectId).toBe("s1");
    expect(draft.status).toBe("PRESENT");
    expect(draft.institutionId).toBe("inst1");
    expect(draft.model).toBe("Attendance");
    expect(draft.action).toBe("CREATE");
    expect(draft.userId).toBe("u1");
    expect(draft.schoolYearId).toBe("sy1");
    expect(draft.includeSubstitutes).toBe("true");
  });

  it("allows empty object (all fields optional)", () => {
    const draft: FilterDraftState = {};
    expect(draft.dateFrom).toBeUndefined();
    expect(draft.dateTo).toBeUndefined();
    expect(draft.groupId).toBeUndefined();
    expect(draft.subjectId).toBeUndefined();
    expect(draft.status).toBeUndefined();
    expect(draft.institutionId).toBeUndefined();
    expect(draft.model).toBeUndefined();
    expect(draft.action).toBeUndefined();
    expect(draft.userId).toBeUndefined();
    expect(draft.schoolYearId).toBeUndefined();
    expect(draft.includeSubstitutes).toBeUndefined();
  });

  it("allows partial assignment of only date fields", () => {
    const draft: FilterDraftState = {
      dateFrom: "2026-05-01",
      dateTo: "2026-05-16",
    };

    expect(draft.dateFrom).toBe("2026-05-01");
    expect(draft.dateTo).toBe("2026-05-16");
    expect(draft.groupId).toBeUndefined();
    expect(draft.status).toBeUndefined();
  });

  it("assignable from a spread of existing FilterDraftState", () => {
    const base: FilterDraftState = { dateFrom: "2026-05-01" };
    const updated: FilterDraftState = { ...base, dateTo: "2026-05-16" };

    expect(updated.dateFrom).toBe("2026-05-01");
    expect(updated.dateTo).toBe("2026-05-16");
  });
});
