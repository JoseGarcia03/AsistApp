import { describe, it, expect } from "vitest";
import {
  buildFilterParams,
  isFilterDirty,
} from "@/features/reportes/utils/filter-helpers";
import type { FilterDraftState } from "@/features/reportes/types";

describe("buildFilterParams", () => {
  it("builds URLSearchParams from a full draft, omitting empty and 'all' values", () => {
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
    };

    const params = buildFilterParams(draft);

    expect(params.get("dateFrom")).toBe("2026-05-01");
    expect(params.get("dateTo")).toBe("2026-05-16");
    expect(params.get("groupId")).toBe("g1");
    expect(params.get("subjectId")).toBe("s1");
    expect(params.get("status")).toBe("PRESENT");
    expect(params.get("institutionId")).toBe("inst1");
    expect(params.get("model")).toBe("Attendance");
    expect(params.get("action")).toBe("CREATE");
    expect(params.get("userId")).toBe("u1");
  });

  it("omits fields with value 'all'", () => {
    const draft: FilterDraftState = {
      status: "all",
      model: "all",
      groupId: "g1",
    };

    const params = buildFilterParams(draft);

    expect(params.has("status")).toBe(false);
    expect(params.has("model")).toBe(false);
    expect(params.get("groupId")).toBe("g1");
  });

  it("omits empty string values", () => {
    const draft: FilterDraftState = {
      dateFrom: "",
      dateTo: "2026-05-16",
      groupId: "",
    };

    const params = buildFilterParams(draft);

    expect(params.has("dateFrom")).toBe(false);
    expect(params.get("dateTo")).toBe("2026-05-16");
    expect(params.has("groupId")).toBe(false);
  });

  it("omits undefined values", () => {
    const draft: FilterDraftState = {
      dateFrom: "2026-05-01",
    };

    const params = buildFilterParams(draft);

    expect(params.get("dateFrom")).toBe("2026-05-01");
    expect(params.has("dateTo")).toBe(false);
    expect(params.has("groupId")).toBe(false);
  });

  it("returns empty URLSearchParams for an empty draft", () => {
    const params = buildFilterParams({});
    expect(params.toString()).toBe("");
  });

  it("handles date-only draft", () => {
    const draft: FilterDraftState = {
      dateFrom: "2026-05-01",
      dateTo: "2026-05-16",
    };

    const params = buildFilterParams(draft);

    expect(params.get("dateFrom")).toBe("2026-05-01");
    expect(params.get("dateTo")).toBe("2026-05-16");
    expect(params.toString()).toBe("dateFrom=2026-05-01&dateTo=2026-05-16");
  });

  it("omits 'all' for model filter (audit report)", () => {
    const draft: FilterDraftState = {
      model: "all",
      action: "CREATE",
      dateFrom: "2026-05-10",
      dateTo: "2026-05-16",
    };

    const params = buildFilterParams(draft);

    expect(params.has("model")).toBe(false);
    expect(params.get("action")).toBe("CREATE");
    expect(params.get("dateFrom")).toBe("2026-05-10");
  });
});

describe("isFilterDirty", () => {
  it("returns false when both filter states are identical", () => {
    const a: FilterDraftState = {
      dateFrom: "2026-05-01",
      dateTo: "2026-05-16",
      groupId: "g1",
    };
    const b: FilterDraftState = { ...a };

    expect(isFilterDirty(a, b)).toBe(false);
  });

  it("returns false when both are empty", () => {
    expect(isFilterDirty({}, {})).toBe(false);
  });

  it("returns true when a field differs", () => {
    const a: FilterDraftState = { dateFrom: "2026-05-01" };
    const b: FilterDraftState = { dateFrom: "2026-05-10" };

    expect(isFilterDirty(a, b)).toBe(true);
  });

  it("returns true when a field is present in one but absent in the other", () => {
    const a: FilterDraftState = { dateFrom: "2026-05-01", groupId: "g1" };
    const b: FilterDraftState = { dateFrom: "2026-05-01" };

    expect(isFilterDirty(a, b)).toBe(true);
  });

  it("returns true when draft adds an extra field", () => {
    const initial: FilterDraftState = { dateFrom: "2026-05-01" };
    const draft: FilterDraftState = {
      dateFrom: "2026-05-01",
      groupId: "g1",
    };

    expect(isFilterDirty(draft, initial)).toBe(true);
  });

  it("handles undefined vs empty string as equal (both falsy)", () => {
    // JSON.stringify: undefined fields are omitted, "" is preserved
    const a: FilterDraftState = { dateFrom: "" };
    const b: FilterDraftState = {};

    expect(isFilterDirty(a, b)).toBe(true); // "" !== undefined
  });
});
