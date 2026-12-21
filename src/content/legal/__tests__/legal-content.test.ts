import { describe, it, expect } from "vitest";
import {
  LEGAL_DOCUMENTS,
  LEGAL_DOCUMENT_LIST,
  hasUnapprovedLegalCopy,
  legalPath,
} from "../index";
import { buildToc, parseMarkdown } from "../../../lib/markdown";

describe("legal documents", () => {
  it("publishes the three documents issue #803 asks for", () => {
    expect(LEGAL_DOCUMENT_LIST.map((document) => document.slug)).toEqual([
      "privacy",
      "terms",
      "cookies",
    ]);
  });

  it("keeps each document's slug and its key in step", () => {
    for (const [key, document] of Object.entries(LEGAL_DOCUMENTS)) {
      expect(document.slug).toBe(key);
    }
  });

  it("builds the route path from the slug", () => {
    expect(legalPath("privacy")).toBe("/legal/privacy");
    expect(legalPath("terms")).toBe("/legal/terms");
    expect(legalPath("cookies")).toBe("/legal/cookies");
  });

  it.each(LEGAL_DOCUMENT_LIST)("$slug has a title, a date and a body", (document) => {
    expect(document.title.trim()).not.toBe("");
    expect(document.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(new Date(`${document.lastUpdated}T00:00:00Z`).getTime())).toBe(false);
    expect(document.body.trim().length).toBeGreaterThan(500);
  });

  it.each(LEGAL_DOCUMENT_LIST)("$slug opens with a single level-one title", (document) => {
    const blocks = parseMarkdown(document.body);
    const h1s = blocks.filter((block) => block.type === "heading" && block.level === 1);
    expect(h1s).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ type: "heading", level: 1 });
  });

  it.each(LEGAL_DOCUMENT_LIST)("$slug has sections for the table of contents", (document) => {
    const toc = buildToc(parseMarkdown(document.body));
    expect(toc.length).toBeGreaterThanOrEqual(3);
    // Duplicate slugs would make two entries point at the same anchor.
    expect(new Set(toc.map((entry) => entry.id)).size).toBe(toc.length);
  });

  it.each(LEGAL_DOCUMENT_LIST)("$slug contains no raw HTML", (document) => {
    // The renderer would display it inertly, but legal copy has no business
    // carrying markup in the first place.
    expect(document.body).not.toMatch(/<[a-zA-Z/!][^>]*>/);
  });

  it("marks every unreviewed document as a placeholder, and says so out loud", () => {
    // This is the release gate: while anything here is a placeholder, the
    // pages show a draft notice and the release checklist's "legal copy
    // approved" box cannot honestly be ticked. When legal signs the copy off,
    // flipping `status` to "approved" is what makes this expectation change.
    const unapproved = LEGAL_DOCUMENT_LIST.filter((document) => document.status !== "approved");
    expect(hasUnapprovedLegalCopy()).toBe(unapproved.length > 0);

    for (const document of unapproved) {
      expect(document.status).toBe("placeholder");
    }
  });

  it("reports approval only when every document is approved", () => {
    const allApproved = LEGAL_DOCUMENT_LIST.every((document) => document.status === "approved");
    expect(hasUnapprovedLegalCopy()).toBe(!allApproved);
  });
});
