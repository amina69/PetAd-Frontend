import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Avatar, getInitials } from "../Avatar";

describe("getInitials", () => {
  it("takes the first and last word", () => {
    expect(getInitials("Ada Lovelace")).toBe("AL");
  });

  it("skips the middle names rather than running out of room", () => {
    expect(getInitials("Grace Brewster Murray Hopper")).toBe("GH");
  });

  it("returns a single initial for a mononym", () => {
    expect(getInitials("Simba")).toBe("S");
  });

  it("ignores punctuation and collapses extra whitespace", () => {
    expect(getInitials("  'Mr.'   Whiskers  ")).toBe("MW");
  });

  it("upper-cases a lowercase name", () => {
    expect(getInitials("ada lovelace")).toBe("AL");
  });

  it("handles names outside the Latin alphabet", () => {
    expect(getInitials("Ада Лавлейс")).toBe("АЛ");
  });

  it("returns an empty string when there is no letter to take", () => {
    expect(getInitials("   ")).toBe("");
    expect(getInitials("!!!")).toBe("");
  });
});

describe("Avatar", () => {
  it("shows the portrait when one is supplied", () => {
    render(<Avatar name="Ada Lovelace" src="/ada.jpg" />);
    expect(screen.getByTestId("avatar-image")).toHaveAttribute("src", "/ada.jpg");
  });

  it("shows initials when no portrait is supplied", () => {
    render(<Avatar name="Ada Lovelace" />);
    expect(screen.queryByTestId("avatar-image")).toBeNull();
    expect(screen.getByTestId("avatar-initials")).toHaveTextContent("AL");
  });

  // The acceptance criterion for issue #764.
  it("falls back to initials when the portrait fails, without layout shift", () => {
    render(<Avatar name="Ada Lovelace" src="/missing.jpg" size="lg" />);
    const frame = screen.getByTestId("avatar");

    // The frame's size classes before the failure...
    const classesBefore = frame.className;
    expect(screen.getByTestId("avatar-image")).toBeInTheDocument();

    fireEvent.error(screen.getByTestId("avatar-image"));

    // ...are exactly the classes after it. The frame carries the size, so the
    // box the avatar occupies cannot change when the image drops out.
    expect(frame.className).toBe(classesBefore);
    expect(frame).toHaveClass("avatar--lg");
    expect(screen.queryByTestId("avatar-image")).toBeNull();
    expect(screen.getByTestId("avatar-initials")).toHaveTextContent("AL");
  });

  it("renders the initials underneath the portrait, so the fallback needs no new box", () => {
    render(<Avatar name="Ada Lovelace" src="/ada.jpg" />);
    // Both present at once: swapping is a removal, never an insertion.
    expect(screen.getByTestId("avatar-initials")).toBeInTheDocument();
    expect(screen.getByTestId("avatar-image")).toBeInTheDocument();
  });

  it("retries when a new portrait replaces a broken one", () => {
    const { rerender } = render(<Avatar name="Ada Lovelace" src="/missing.jpg" />);
    fireEvent.error(screen.getByTestId("avatar-image"));
    expect(screen.queryByTestId("avatar-image")).toBeNull();

    rerender(<Avatar name="Ada Lovelace" src="/ada.jpg" />);
    expect(screen.getByTestId("avatar-image")).toHaveAttribute("src", "/ada.jpg");
  });

  it("falls back to a neutral glyph when the name yields no initials", () => {
    render(<Avatar name="???" />);
    expect(screen.getByTestId("avatar-initials")).toHaveTextContent("?");
  });

  it("defaults to the medium size", () => {
    render(<Avatar name="Ada Lovelace" />);
    expect(screen.getByTestId("avatar")).toHaveClass("avatar--md");
  });

  it.each(["xs", "sm", "md", "lg", "xl"] as const)("applies the %s size class", (size) => {
    render(<Avatar name="Ada Lovelace" size={size} />);
    expect(screen.getByTestId("avatar")).toHaveClass(`avatar--${size}`);
  });

  it("names itself for assistive technology", () => {
    render(<Avatar name="Ada Lovelace" src="/ada.jpg" />);
    expect(screen.getByRole("img", { name: "Ada Lovelace" })).toBeInTheDocument();
    // The portrait itself is redundant once the frame is labelled.
    expect(screen.getByTestId("avatar-image")).toHaveAttribute("alt", "");
  });

  it("hides itself entirely when decorative", () => {
    render(<Avatar name="Ada Lovelace" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByTestId("avatar")).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps caller class names alongside its own", () => {
    render(<Avatar name="Ada Lovelace" className="ring-2" />);
    const frame = screen.getByTestId("avatar");
    expect(frame).toHaveClass("avatar", "avatar--md", "ring-2");
  });
});
