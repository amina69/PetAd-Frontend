import { useMemo } from "react";
import { Markdown } from "../../components/ui/Markdown";
import { buildToc, parseMarkdown } from "../../lib/markdown";
import type { LegalDocument } from "../../content/legal";

export interface LegalDocumentPageProps {
  document: LegalDocument;
}

/** Formats an ISO date for display, falling back to the raw value if it is unparseable. */
function formatLastUpdated(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * The shared shell for every legal page.
 *
 * The three documents differ only in their copy, so they share one layout: a
 * title, the date the copy last changed, a table of contents built from the
 * document's own headings, and the body itself.
 *
 * The body goes through {@link Markdown}, which renders to React elements and
 * never to HTML, so a document containing markup displays it rather than
 * running it.
 */
export function LegalDocumentPage({ document }: LegalDocumentPageProps) {
  const { blocks, toc } = useMemo(() => {
    const parsed = parseMarkdown(document.body);
    return { blocks: parsed, toc: buildToc(parsed) };
  }, [document.body]);

  // The Markdown source carries its own `# Title`; the page heading would
  // duplicate it, so the body is rendered from the first heading onwards only.
  const bodyWithoutTitle = useMemo(() => {
    const firstHeading = blocks.findIndex((block) => block.type === "heading" && block.level === 1);
    if (firstHeading === -1) return document.body;

    // Drop everything up to and including the leading `# Title` line.
    const lines = document.body.replace(/\r\n?/g, "\n").split("\n");
    const titleLine = lines.findIndex((line) => /^#\s+/.test(line));
    return titleLine === -1 ? document.body : lines.slice(titleLine + 1).join("\n").trimStart();
  }, [blocks, document.body]);

  return (
    <article className="legal-page" data-testid="legal-page" data-slug={document.slug}>
      <header className="legal-page__header">
        <h1 className="legal-page__title">{document.title}</h1>
        <p className="legal-page__updated">
          Last updated{" "}
          <time dateTime={document.lastUpdated}>{formatLastUpdated(document.lastUpdated)}</time>
        </p>
      </header>

      {document.status === "placeholder" ? (
        <aside className="legal-page__notice" role="note" data-testid="legal-placeholder-notice">
          <strong>Draft copy — not yet reviewed.</strong> This text is a placeholder written so the
          page can be built and tested. It has not been approved by a lawyer and must not be relied
          on. Final copy replaces it before release.
        </aside>
      ) : null}

      {toc.length > 0 ? (
        <nav className="legal-page__toc" aria-labelledby="legal-toc-heading" data-testid="legal-toc">
          <h2 className="legal-page__toc-heading" id="legal-toc-heading">
            On this page
          </h2>
          <ol className="legal-page__toc-list">
            {toc.map((entry) => (
              <li key={entry.id} className={`legal-page__toc-item legal-page__toc-item--${entry.level}`}>
                <a href={`#${entry.id}`}>{entry.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}

      <Markdown className="legal-page__body">{bodyWithoutTitle}</Markdown>
    </article>
  );
}
