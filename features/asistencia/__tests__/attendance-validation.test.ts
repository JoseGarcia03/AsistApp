import { describe, it, expect } from "vitest";
import {
  getDateWindow,
  validateDateInWindow,
  validateEditAccess,
  normalizeDate,
  isSameDay,
} from "../attendance-validation";

describe("normalizeDate", () => {
  it("normalizes a Date to midnight local time", () => {
    const d = new Date("2026-05-16T15:30:00.000Z");
    const result = normalizeDate(d);
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(4);
    expect(result.getDate()).toBe(16);
    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getSeconds()).toBe(0);
  });

  it("normalizes an ISO string to midnight local time", () => {
    const result = normalizeDate("2026-05-16");
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(4);
    expect(result.getDate()).toBe(16);
    expect(result.getHours()).toBe(0);
  });
});

describe("isSameDay", () => {
  it("returns true for same date", () => {
    const a = new Date("2026-05-16T10:00:00Z");
    const b = new Date("2026-05-16T22:00:00Z");
    expect(isSameDay(a, b)).toBe(true);
  });

  it("returns false for different dates", () => {
    const a = new Date("2026-05-16T00:00:00Z");
    const b = new Date("2026-05-17T00:00:00Z");
    expect(isSameDay(a, b)).toBe(false);
  });
});

describe("getDateWindow", () => {
  // Usar normalizeDate para crear fechas consistentes con la implementación
  const today = normalizeDate(new Date("2026-05-16T12:00:00"));

  it("gives PROFESOR today + last 6 days (7 total)", () => {
    const window = getDateWindow("PROFESOR", today);
    expect(window.minDate.getTime()).toBe(
      normalizeDate(new Date("2026-05-10T12:00:00")).getTime(),
    );
    expect(window.maxDate.getTime()).toBe(
      today.getTime(),
    );
  });

  it("gives ADMIN full school year", () => {
    const schoolYearStart = normalizeDate(new Date("2026-02-01T12:00:00"));
    const schoolYearEnd = normalizeDate(new Date("2026-12-20T12:00:00"));
    const window = getDateWindow("ADMIN", today, schoolYearStart, schoolYearEnd);
    expect(window.minDate.getTime()).toBe(schoolYearStart.getTime());
    expect(window.maxDate.getTime()).toBe(schoolYearEnd.getTime());
  });

  it("gives COORDINADOR full school year", () => {
    const schoolYearStart = normalizeDate(new Date("2026-02-01T12:00:00"));
    const schoolYearEnd = normalizeDate(new Date("2026-12-20T12:00:00"));
    const window = getDateWindow("COORDINADOR", today, schoolYearStart, schoolYearEnd);
    expect(window.minDate.getTime()).toBe(schoolYearStart.getTime());
    expect(window.maxDate.getTime()).toBe(schoolYearEnd.getTime());
  });

  it("gives SUPER_ADMIN same as ADMIN window", () => {
    const schoolYearStart = normalizeDate(new Date("2026-02-01T12:00:00"));
    const schoolYearEnd = normalizeDate(new Date("2026-12-20T12:00:00"));
    const window = getDateWindow("SUPER_ADMIN", today, schoolYearStart, schoolYearEnd);
    expect(window.minDate.getTime()).toBe(schoolYearStart.getTime());
    expect(window.maxDate.getTime()).toBe(schoolYearEnd.getTime());
  });
});

describe("validateDateInWindow", () => {
  const today = normalizeDate(new Date("2026-05-16T12:00:00"));

  it("accepts today for PROFESOR", () => {
    const result = validateDateInWindow("PROFESOR", today, today);
    expect(result.valid).toBe(true);
  });

  it("rejects future date for PROFESOR", () => {
    const future = normalizeDate(new Date("2026-05-17T12:00:00"));
    const result = validateDateInWindow("PROFESOR", future, today);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("futura");
  });

  it("rejects date beyond 7 days ago for PROFESOR", () => {
    const tooOld = normalizeDate(new Date("2026-05-08T12:00:00"));
    const result = validateDateInWindow("PROFESOR", tooOld, today);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("últimos 7 días");
  });

  it("accepts date 6 days ago for PROFESOR", () => {
    const sixDaysAgo = normalizeDate(new Date("2026-05-10T12:00:00"));
    const result = validateDateInWindow("PROFESOR", sixDaysAgo, today);
    expect(result.valid).toBe(true);
  });

  it("accepts any date in school year for ADMIN", () => {
    const schoolYearStart = normalizeDate(new Date("2026-02-01T12:00:00"));
    const schoolYearEnd = normalizeDate(new Date("2026-12-20T12:00:00"));
    const midYear = normalizeDate(new Date("2026-06-15T12:00:00"));
    const result = validateDateInWindow("ADMIN", midYear, today, schoolYearStart, schoolYearEnd);
    expect(result.valid).toBe(true);
  });

  it("rejects date outside school year for ADMIN", () => {
    const schoolYearStart = normalizeDate(new Date("2026-02-01T12:00:00"));
    const schoolYearEnd = normalizeDate(new Date("2026-12-20T12:00:00"));
    const before = normalizeDate(new Date("2026-01-15T12:00:00"));
    const result = validateDateInWindow("ADMIN", before, today, schoolYearStart, schoolYearEnd);
    expect(result.valid).toBe(false);
    expect(result.error).toContain("año escolar");
  });
});

describe("validateEditAccess", () => {
  const today = normalizeDate(new Date("2026-05-16T12:00:00"));

  it("allows PROFESOR to edit today", () => {
    const result = validateEditAccess("PROFESOR", today, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(false);
  });

  it("allows PROFESOR editing within 7-day window with editReason required", () => {
    const yesterday = normalizeDate(new Date("2026-05-15T12:00:00"));
    const result = validateEditAccess("PROFESOR", yesterday, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(true);
  });

  it("rejects PROFESOR editing date older than 7 days", () => {
    const eightDaysAgo = normalizeDate(new Date("2026-05-08T12:00:00"));
    const result = validateEditAccess("PROFESOR", eightDaysAgo, today);
    expect(result.allowed).toBe(false);
    expect(result.error).toContain("últimos 7 días");
  });

  it("rejects PROFESOR editing future date", () => {
    const tomorrow = normalizeDate(new Date("2026-05-18T12:00:00"));
    const result = validateEditAccess("PROFESOR", tomorrow, today);
    expect(result.allowed).toBe(false);
    expect(result.error).toContain("futuros");
  });

  it("allows ADMIN to edit past date with editReason required", () => {
    const yesterday = normalizeDate(new Date("2026-05-15T12:00:00"));
    const result = validateEditAccess("ADMIN", yesterday, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(true);
  });

  it("allows ADMIN to edit today without editReason", () => {
    const result = validateEditAccess("ADMIN", today, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(false);
  });

  it("allows COORDINADOR to edit past date with editReason required", () => {
    const yesterday = normalizeDate(new Date("2026-05-15T12:00:00"));
    const result = validateEditAccess("COORDINADOR", yesterday, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(true);
  });

  it("allows SUPER_ADMIN to edit past date with editReason required", () => {
    const yesterday = normalizeDate(new Date("2026-05-15T12:00:00"));
    const result = validateEditAccess("SUPER_ADMIN", yesterday, today);
    expect(result.allowed).toBe(true);
    expect(result.requiresEditReason).toBe(true);
  });
});
