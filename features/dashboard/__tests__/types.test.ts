import { describe, it, expect } from "vitest";
import type { DashboardKpisResult } from "@/features/dashboard/types";
import type { KpiItem } from "@/features/reportes/types";

describe("DashboardKpisResult type", () => {
  it("is structurally compatible with KpiItem array in success case", () => {
    const successResult: DashboardKpisResult = {
      success: true,
      data: [
        { label: "Matrículas activas", value: 150, variant: "success" },
        { label: "Asistencia hoy", value: 42, variant: "default" },
      ] as KpiItem[],
    };

    expect(successResult.success).toBe(true);
    expect(successResult.data).toHaveLength(2);
    expect(successResult.data[0].label).toBe("Matrículas activas");
    expect(successResult.data[0].value).toBe(150);
  });

  it("is structurally compatible with error string in failure case", () => {
    const failResult: DashboardKpisResult = {
      success: false,
      error: "Sin permiso para ver el dashboard",
    };

    expect(failResult.success).toBe(false);
    if (!failResult.success) {
      expect(failResult.error).toBe("Sin permiso para ver el dashboard");
    }
  });

  it("discriminates between success and error via the success field", () => {
    // Assigning a success to a success case, then checking type narrowing
    function unwrapKpis(result: DashboardKpisResult): KpiItem[] | null {
      if (result.success) return result.data;
      return null;
    }

    const ok: DashboardKpisResult = {
      success: true,
      data: [{ label: "OK", value: 1, variant: "default" }],
    };
    const fail: DashboardKpisResult = {
      success: false,
      error: "fail",
    };

    expect(unwrapKpis(ok)).toHaveLength(1);
    expect(unwrapKpis(fail)).toBeNull();
  });
});
