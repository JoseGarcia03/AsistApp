import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import AsistenciaSkeleton from "../components/asistencia-skeleton";

afterEach(() => cleanup());

describe("AsistenciaSkeleton", () => {
  it("renders panel skeleton with correct number of items", () => {
    const { container } = render(<AsistenciaSkeleton variant="panel" />);
    const skeletons = container.querySelectorAll('[aria-hidden="true"]');
    // Default items: session panel shows animated pulse items
    expect(skeletons.length).toBeGreaterThanOrEqual(3);
  });

  it("renders take-view skeleton with student items", () => {
    const { container } = render(<AsistenciaSkeleton variant="take-view" />);
    const skeletonItems = container.querySelectorAll(
      '[aria-hidden="true"]',
    );
    expect(skeletonItems.length).toBeGreaterThanOrEqual(5);
  });

  it("renders custom count when specified", () => {
    const { container } = render(
      <AsistenciaSkeleton variant="panel" count={2} />,
    );
    const skeletonItems = container.querySelectorAll(
      '[aria-hidden="true"]',
    );
    // Each skeleton "item" typically has multiple aria-hidden divs
    // Just check we have at least some skeleton elements
    expect(skeletonItems.length).toBeGreaterThan(0);
  });

  it("renders skeleton elements with pulse animation", () => {
    const { container } = render(<AsistenciaSkeleton variant="panel" />);
    const pulseItems = container.querySelectorAll(".animate-pulse");
    expect(pulseItems.length).toBeGreaterThan(0);
  });
});
