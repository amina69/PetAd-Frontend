import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Badge } from "../Badge";

describe("Badge", () => {
  it("renders its label", () => {
    render(<Badge>Approved</Badge>);
    expect(screen.getByText("Approved")).toBeInTheDocument();
  });

  it("defaults to the neutral tone", () => {
    const { container } = render(<Badge>Draft</Badge>);
    expect(container.firstElementChild).toHaveClass("status-badge", "status-badge--gray");
  });

  it.each(["gray", "blue", "teal", "green", "amber", "red"] as const)("applies the %s tone", (tone) => {
    const { container } = render(<Badge tone={tone}>Label</Badge>);
    expect(container.firstElementChild).toHaveClass(`status-badge--${tone}`);
  });

  it("pulses only when asked", () => {
    const { container, rerender } = render(<Badge>Quiet</Badge>);
    expect(container.firstElementChild).not.toHaveClass("status-badge--pulse");

    rerender(<Badge pulse>Noisy</Badge>);
    expect(container.firstElementChild).toHaveClass("status-badge--pulse");
  });

  it("renders a leading icon in its own wrapper", () => {
    const { container } = render(<Badge icon={<svg data-testid="glyph" />}>Verified</Badge>);
    expect(container.querySelector(".status-badge__icon")).toContainElement(screen.getByTestId("glyph"));
  });

  it("omits the icon wrapper when there is no icon", () => {
    const { container } = render(<Badge>Plain</Badge>);
    expect(container.querySelector(".status-badge__icon")).toBeNull();
  });

  it("keeps caller class names alongside its own", () => {
    const { container } = render(<Badge className="ml-2">Label</Badge>);
    expect(container.firstElementChild).toHaveClass("status-badge", "status-badge--gray", "ml-2");
  });

  it("forwards arbitrary span attributes", () => {
    render(<Badge title="Tooltip text" data-testid="badge">Label</Badge>);
    expect(screen.getByTestId("badge")).toHaveAttribute("title", "Tooltip text");
  });
});
