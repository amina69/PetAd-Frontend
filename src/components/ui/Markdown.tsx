import { Fragment } from "react";
import type { ReactNode } from "react";
import { parseMarkdown } from "../../lib/markdown";
import type { BlockNode, InlineNode } from "../../lib/markdown";

export interface MarkdownProps {
  /** The Markdown source. Treated strictly as text: no HTML pass. */
  children: string;
  className?: string;
}

function renderInline(nodes: InlineNode[]): ReactNode {
  return nodes.map((node, index) => {
    const key = `${node.type}-${index}`;

    switch (node.type) {
      case "text":
        // A string child: React escapes it, so `<script>` arrives as five
        // visible characters rather than an element.
        return <Fragment key={key}>{node.value}</Fragment>;
      case "strong":
        return <strong key={key}>{renderInline(node.children)}</strong>;
      case "emphasis":
        return <em key={key}>{renderInline(node.children)}</em>;
      case "inlineCode":
        return (
          <code key={key} className="markdown__code">
            {node.value}
          </code>
        );
      case "link":
        return (
          <a
            key={key}
            href={node.href}
            className="markdown__link"
            // noopener/noreferrer on every external link: the new tab must not
            // get a handle on this window.
            {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {renderInline(node.children)}
          </a>
        );
    }
  });
}

function renderBlock(block: BlockNode, index: number): ReactNode {
  const key = `${block.type}-${index}`;

  switch (block.type) {
    case "heading": {
      const Tag = `h${block.level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      // The id is the table of contents' anchor target.
      return (
        <Tag key={key} id={block.id} className={`markdown__heading markdown__heading--${block.level}`}>
          {renderInline(block.children)}
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p key={key} className="markdown__paragraph">
          {renderInline(block.children)}
        </p>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag key={key} className={`markdown__list markdown__list--${block.ordered ? "ordered" : "bullet"}`}>
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex} className="markdown__list-item">
              {renderInline(item)}
            </li>
          ))}
        </Tag>
      );
    }
    case "quote":
      return (
        <blockquote key={key} className="markdown__quote">
          {renderInline(block.children)}
        </blockquote>
      );
    case "code":
      return (
        <pre key={key} className="markdown__pre">
          <code>{block.value}</code>
        </pre>
      );
    case "rule":
      return <hr key={key} className="markdown__rule" />;
  }
}

/**
 * Renders Markdown as React elements.
 *
 * There is no HTML path through this component: {@link parseMarkdown} produces
 * a tree of known node types, and every leaf reaches the DOM as a string child,
 * which React escapes. Raw HTML in the source is therefore displayed rather
 * than executed — and `dangerouslySetInnerHTML`, which `no-restricted-syntax`
 * bans repo-wide, is never needed.
 */
export function Markdown({ children, className }: MarkdownProps) {
  const blocks = parseMarkdown(children);

  return (
    <div className={["markdown", className].filter(Boolean).join(" ")} data-testid="markdown">
      {blocks.map(renderBlock)}
    </div>
  );
}
