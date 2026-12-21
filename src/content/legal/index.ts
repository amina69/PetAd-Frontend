import cookiesSource from "./cookies.md?raw";
import privacySource from "./privacy.md?raw";
import termsSource from "./terms.md?raw";

/**
 * Review state of a legal document.
 *
 * `placeholder` means the copy was drafted to build against and has *not* been
 * through legal review. The pages render a visible notice while a document sits
 * in this state, and the release checklist blocks a production release until
 * every document reads `approved` — issue #803 asks that nothing ship
 * unreviewed, and a silent default is how that goes wrong.
 */
export type LegalDocumentStatus = "placeholder" | "approved";

export interface LegalDocument {
  /** URL segment under `/legal`. */
  slug: "privacy" | "terms" | "cookies";
  /** Page title and the label used in the footer. */
  title: string;
  /** Shown under the title. ISO 8601, so it can be formatted per locale. */
  lastUpdated: string;
  status: LegalDocumentStatus;
  /** Markdown source, rendered by `Markdown`. Never treated as HTML. */
  body: string;
}

export const LEGAL_DOCUMENTS: Record<LegalDocument["slug"], LegalDocument> = {
  privacy: {
    slug: "privacy",
    title: "Privacy policy",
    lastUpdated: "2026-12-21",
    status: "placeholder",
    body: privacySource,
  },
  terms: {
    slug: "terms",
    title: "Terms of service",
    lastUpdated: "2026-12-21",
    status: "placeholder",
    body: termsSource,
  },
  cookies: {
    slug: "cookies",
    title: "Cookie policy",
    lastUpdated: "2026-12-21",
    status: "placeholder",
    body: cookiesSource,
  },
};

/** Route path for a legal document, so links and routes cannot drift apart. */
export function legalPath(slug: LegalDocument["slug"]): string {
  return `/legal/${slug}`;
}

/** The documents in the order the footer lists them. */
export const LEGAL_DOCUMENT_LIST: LegalDocument[] = [
  LEGAL_DOCUMENTS.privacy,
  LEGAL_DOCUMENTS.terms,
  LEGAL_DOCUMENTS.cookies,
];

/** True while any document is still awaiting legal review. */
export function hasUnapprovedLegalCopy(): boolean {
  return LEGAL_DOCUMENT_LIST.some((document) => document.status !== "approved");
}
