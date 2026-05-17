import { describe, it, expect } from "vitest";
import {
  validateDateRange,
  getDefaultDateFrom,
  getDefaultDateTo,
  getDefaultAuditDateFrom,
} from "@/features/reportes/utils/date-validation";

describe("validateDateRange", () => {
  it("returns null for valid range within limit", () => {
    const result = validateDateRange("2026-05-01", "2026-05-16", 31);
    expect(result).toBeNull();
  });

  it("returns null for single day", () => {
    const result = validateDateRange("2026-05-16", "2026-05-16", 31);
    expect(result).toBeNull();
  });

  it("returns error when range exceeds max days (31-day limit)", () => {
    const result = validateDateRange("2026-05-01", "2026-06-02", 31);
    expect(result).toBe("El rango de fechas no puede exceder 31 días");
  });

  it("returns error when range exceeds max days (30-day audit limit)", () => {
    const result = validateDateRange("2026-04-15", "2026-05-16", 30);
    expect(result).toBe("El rango de fechas no puede exceder 30 días");
  });

  it("returns null when range exactly equals max days", () => {
    const result = validateDateRange("2026-04-16", "2026-05-16", 30);
    expect(result).toBeNull();
  });

  it("returns error for invalid date strings", () => {
    const result = validateDateRange("not-a-date", "2026-05-16", 31);
    expect(result).toBe("Fechas inválidas");
  });

  it("returns error when dateFrom > dateTo", () => {
    const result = validateDateRange("2026-05-16", "2026-05-01", 31);
    expect(result).toBe(
      "La fecha inicial no puede ser mayor a la fecha final",
    );
  });

  it("returns error for both invalid dates", () => {
    const result = validateDateRange("abc", "def", 31);
    expect(result).toBe("Fechas inválidas");
  });

  it("returns null for year boundaries", () => {
    const result = validateDateRange("2025-12-30", "2026-01-02", 31);
    expect(result).toBeNull();
  });
});

describe("getDefaultDateFrom", () => {
  it("returns a date string in YYYY-MM-DD format", () => {
    const result = getDefaultDateFrom();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("returns string matching YYYY-MM-DD pattern", () => {
    expect(getDefaultDateFrom()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("getDefaultDateTo", () => {
  it("returns today in YYYY-MM-DD format", () => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    expect(getDefaultDateTo()).toBe(today);
  });

  it("returns string matching YYYY-MM-DD pattern", () => {
    expect(getDefaultDateTo()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("getDefaultAuditDateFrom", () => {
  it("returns date 7 days ago in YYYY-MM-DD format", () => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    expect(getDefaultAuditDateFrom()).toBe(expected);
  });

  it("returns string matching YYYY-MM-DD pattern", () => {
    expect(getDefaultAuditDateFrom()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
