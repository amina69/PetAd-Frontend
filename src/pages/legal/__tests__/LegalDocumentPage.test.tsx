import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { LegalDocumentPage } from "../LegalDocumentPage";
import { LEGAL_DOCUMENTS } from "../../../content/legal";
import type { LegalDocument } from "../../../content/legal";

const approved: LegalDocument = { ...LEGAL_DOCUMENTS.privacy, status: "approved" };

describe("LegalDocumentPage", () => {
  it("renders the document title as the page heading", () => {
    render(<LegalDocumentPage document={approved} />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeInTheDocument();
  });

  it("does not repeat the title from the Markdown body", () => {
    render(<LegalDocumentPage document={approved} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows when the copy was last updated, in a machine-readable element", () => {
    const { container } = render(<LegalDocumentPage document={approved} />);
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("dateTime", "2026-12-21");
    expect(time?.textContent).toContain("2026");
  });

  it("falls back to the raw value if the date cannot be parsed", () => {
    render(<LegalDocumentPage document={{ ...approved, lastUpdated: "not-a-date" }} />);
    expect(screen.getByText("not-a-date")).toBeInTheDocument();
  });

  describe("table of contents", () => {
    it("lists the document's sections and links to their anchors", () => {
      render(<LegalDocumentPage document={approved} />);
      const toc = screen.getByTestId("legal-toc");
      const links = within(toc).getAllByRole("link");

      expect(links.length).toBeGreaterThanOrEqual(3);
      for (const link of links) {
        const href = link.getAttribute("href") ?? "";
        expect(href.startsWith("#")).toBe(true);
        // Every entry must land on a heading that actually exists.
        expect(document.getElementById(href.slice(1))).not.toBeNull();
      }
    });

    it("is omitted for a document with no sections", () => {
      render(<LegalDocumentPage document={{ ...approved, body: "# Title\n\nJust a paragraph." }} />);
      expect(screen.queryByTestId("legal-toc")).toBeNull();
    });
  });

  describe("review state", () => {
    it("warns while the copy is a placeholder", () => {
      render(<LegalDocumentPage document={{ ...approved, status: "placeholder" }} />);
      const notice = screen.getByTestId("legal-placeholder-notice");
      expect(notice).toHaveTextContent(/not yet reviewed/i);
      expect(notice).toHaveTextContent(/must not be relied on/i);
    });

    it("drops the warning once the copy is approved", () => {
      render(<LegalDocumentPage document={approved} />);
      expect(screen.queryByTestId("legal-placeholder-notice")).toBeNull();
    });
  });

  it("renders raw HTML in the body inertly", () => {
    const { container } = render(
      <LegalDocumentPage
        document={{ ...approved, body: "# Title\n\n<script>window.legalPwned = true</script>" }}
      />,
    );

    expect(container.querySelector("script")).toBeNull();
    expect((window as unknown as Record<string, unknown>).legalPwned).toBeUndefined();
  });

  it("tags the article with its slug, so styling and tests can target a document", () => {
    render(<LegalDocumentPage document={approved} />);
    expect(screen.getByTestId("legal-page")).toHaveAttribute("data-slug", "privacy");
  });

  it.each(["privacy", "terms", "cookies"] as const)("renders the real %s document", (slug) => {
    render(<LegalDocumentPage document={LEGAL_DOCUMENTS[slug]} />);
    expect(
      screen.getByRole("heading", { level: 1, name: LEGAL_DOCUMENTS[slug].title }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("legal-toc")).toBeInTheDocument();
  });
});
