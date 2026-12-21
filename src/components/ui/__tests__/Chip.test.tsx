import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { Chip } from "../Chip";

describe("Chip", () => {
  it("renders its label", () => {
    render(<Chip>Puppies</Chip>);
    expect(screen.getByText("Puppies")).toBeInTheDocument();
  });

  it("has no remove control when it is not removable", () => {
    render(<Chip>Puppies</Chip>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("exposes the remove control as a named button", () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Remove the puppies filter">
        Puppies
      </Chip>,
    );
    const remove = screen.getByRole("button", { name: "Remove the puppies filter" });
    // A bare <span> would be unreachable by keyboard, and `type` must not
    // default to "submit" or the chip would post any form it sits inside.
    expect(remove.tagName).toBe("BUTTON");
    expect(remove).toHaveAttribute("type", "button");
  });

  it("calls onRemove when the control is clicked", async () => {
    const onRemove = vi.fn();
    render(
      <Chip onRemove={onRemove} removeLabel="Remove">
        Puppies
      </Chip>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("can be removed from the keyboard", async () => {
    const onRemove = vi.fn();
    render(
      <Chip onRemove={onRemove} removeLabel="Remove">
        Puppies
      </Chip>,
    );

    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Remove" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("hides the remove glyph from assistive technology, leaving only the label", () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Remove">
        Puppies
      </Chip>,
    );
    expect(screen.getByRole("button", { name: "Remove" }).querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each(["gray", "blue", "teal", "green", "amber", "red"] as const)("applies the %s tone", (tone) => {
    render(<Chip tone={tone}>Label</Chip>);
    expect(screen.getByTestId("chip")).toHaveClass(`chip--${tone}`);
  });

  it("renders a leading icon, hidden from assistive technology", () => {
    render(<Chip icon={<svg data-testid="glyph" />}>Label</Chip>);
    expect(screen.getByTestId("glyph").parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps caller class names alongside its own", () => {
    render(<Chip className="mr-1">Label</Chip>);
    expect(screen.getByTestId("chip")).toHaveClass("chip", "chip--gray", "mr-1");
  });
});
