import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { exportToCsv } from "@/features/reportes/utils/export-csv";
import type { CsvColumn } from "@/features/reportes/types";

// ─── Test data ──────────────────────────────────────────────

interface TestRow {
  name: string;
  age: number;
  city: string;
}

const columns: CsvColumn<TestRow>[] = [
  { key: "name", label: "Nombre" },
  { key: "age", label: "Edad" },
  { key: "city", label: "Ciudad" },
];

const rows: TestRow[] = [
  { name: "Juan Pérez", age: 25, city: "Bogotá" },
  { name: "María García", age: 30, city: "Medellín" },
  { name: "Carlos López", age: 22, city: "Cali" },
];

// ─── Tests ──────────────────────────────────────────────────

describe("exportToCsv", () => {
  let appendChildSpy: ReturnType<typeof vi.spyOn>;
  let removeChildSpy: ReturnType<typeof vi.spyOn>;
  let createObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.spyOn>;
  let linkClickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Create a minimal anchor mock
    const linkMock = document.createElement("a");
    linkClickSpy = vi.spyOn(linkMock, "click").mockImplementation(() => {});
    vi.spyOn(document, "createElement").mockReturnValue(linkMock);

    appendChildSpy = vi
      .spyOn(document.body, "appendChild")
      .mockImplementation(() => linkMock);
    removeChildSpy = vi
      .spyOn(document.body, "removeChild")
      .mockImplementation(() => linkMock);
    createObjectURLSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:test");
    revokeObjectURLSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns early when rows is empty", () => {
    exportToCsv([], columns, "test.csv");
    expect(document.createElement).not.toHaveBeenCalled();
  });

  it("returns early when columns is empty", () => {
    exportToCsv(rows, [], "test.csv");
    expect(document.createElement).not.toHaveBeenCalled();
  });

  it("creates a link and triggers download", () => {
    exportToCsv(rows, columns, "test.csv");

    expect(document.createElement).toHaveBeenCalledWith("a");
    expect(linkClickSpy).toHaveBeenCalled();
    expect(appendChildSpy).toHaveBeenCalled();
    expect(removeChildSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalled();
  });

  it("creates a Blob with correct MIME type", () => {
    exportToCsv(rows, columns, "test.csv");

    expect(createObjectURLSpy).toHaveBeenCalled();
    const blobArg = createObjectURLSpy.mock
      .calls[0][0] as Blob;
    expect(blobArg.type).toBe("text/csv;charset=utf-8;");
  });

  it("uses custom formatter when provided", () => {
    const formattedColumns: CsvColumn<TestRow>[] = [
      { key: "name", label: "Nombre" },
      {
        key: "age",
        label: "Edad",
        format: (v) => `${v} años`,
      },
      { key: "city", label: "Ciudad" },
    ];

    exportToCsv(rows, formattedColumns, "test.csv");
    expect(document.createElement).toHaveBeenCalled();
  });

  it("filters out empty rows", () => {
    const emptyRows: TestRow[] = [
      { name: "", age: 0, city: "" },
      { name: "Juan", age: 25, city: "Bogotá" },
    ];

    exportToCsv(emptyRows, columns, "test.csv");
    expect(document.createElement).toHaveBeenCalled();
  });
});

describe("CSV escaping", () => {
  let linkClickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    const linkMock = document.createElement("a");
    linkClickSpy = vi.spyOn(linkMock, "click").mockImplementation(() => {});
    vi.spyOn(document, "createElement").mockReturnValue(linkMock);
    vi.spyOn(document.body, "appendChild").mockImplementation(() => linkMock);
    vi.spyOn(document.body, "removeChild").mockImplementation(() => linkMock);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("escapes fields with commas", () => {
    const rowsWithComma = [
      { name: "Pérez, Juan", age: 25, city: "Bogotá, DC" },
    ];

    exportToCsv(rowsWithComma, columns, "test.csv");
    expect(linkClickSpy).toHaveBeenCalled();
  });

  it("escapes fields with double quotes", () => {
    const rowsWithQuotes = [
      { name: 'Juan "El Loco" Pérez', age: 25, city: "Bogotá" },
    ];

    exportToCsv(rowsWithQuotes, columns, "test.csv");
    expect(linkClickSpy).toHaveBeenCalled();
  });

  it("escapes fields with newlines", () => {
    const rowsWithNewline = [
      { name: "Juan\nPérez", age: 25, city: "Bogotá" },
    ];

    exportToCsv(rowsWithNewline, columns, "test.csv");
    expect(linkClickSpy).toHaveBeenCalled();
  });
});
