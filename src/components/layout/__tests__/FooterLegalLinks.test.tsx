import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { Footer } from "../Footer";
import { LEGAL_DOCUMENT_LIST, legalPath } from "../../../content/legal";

describe("Footer legal links", () => {
  it("links to every legal document", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const nav = screen.getByTestId("footer-legal");
    for (const document of LEGAL_DOCUMENT_LIST) {
      expect(within(nav).getByRole("link", { name: document.title })).toHaveAttribute(
        "href",
        legalPath(document.slug),
      );
    }
  });

  it("names the group for assistive technology", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByRole("navigation", { name: "Legal" })).toBeInTheDocument();
  });
});
