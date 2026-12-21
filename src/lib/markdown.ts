/**
 * A deliberately small Markdown parser for legal copy.
 *
 * Why not a library: the CI gate `git diff --exit-code -- package-lock.json`
 * forbids adding a dependency, and `no-restricted-syntax` forbids
 * `dangerouslySetInnerHTML`. Both point the same way — parse to a tree and let
 * React render it as elements.
 *
 * Safety comes from the shape of the output, not from sanitising the input.
 * This parser has no HTML pass at all: a line of markup is never markup to it,
 * only text, and React escapes text when it renders it. So raw HTML in the
 * source is inert by construction, which is the acceptance criterion for
 * issue #803, rather than inert because a blocklist happened to catch it.
 *
 * The grammar covers what legal copy uses: ATX headings, paragraphs, bullet and
 * ordered lists, block quotes, fenced code, horizontal rules, and inline
 * strong/emphasis/code/links.
 */

/** A heading, with the slug the table of contents links to. */
export interface HeadingNode {
  type: "heading";
  level: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  children: InlineNode[];
}

export interface ParagraphNode {
  type: "paragraph";
  children: InlineNode[];
}

export interface ListNode {
  type: "list";
  ordered: boolean;
  items: InlineNode[][];
}

export interface QuoteNode {
  type: "quote";
  children: InlineNode[];
}

export interface CodeNode {
  type: "code";
  value: string;
}

export interface RuleNode {
  type: "rule";
}

export type BlockNode = HeadingNode | ParagraphNode | ListNode | QuoteNode | CodeNode | RuleNode;

export interface TextNode {
  type: "text";
  value: string;
}

export interface StrongNode {
  type: "strong";
  children: InlineNode[];
}

export interface EmphasisNode {
  type: "emphasis";
  children: InlineNode[];
}

export interface InlineCodeNode {
  type: "inlineCode";
  value: string;
}

export interface LinkNode {
  type: "link";
  href: string;
  /** True when the destination leaves the app, so the renderer can mark it. */
  external: boolean;
  children: InlineNode[];
}

export type InlineNode = TextNode | StrongNode | EmphasisNode | InlineCodeNode | LinkNode;

/** One table-of-contents entry. Only `h2` and `h3` are deep enough to list. */
export interface TocEntry {
  id: string;
  level: 2 | 3;
  text: string;
}

/**
 * Turns heading text into a URL fragment.
 *
 * Strips inline markup first so "**Your rights**" and "Your rights" agree, then
 * keeps letters, numbers and dashes.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Decides whether a link destination is safe to put in an `href`.
 *
 * An allow-list, not a blocklist: a scheme has to be one we named to survive.
 * That keeps out `javascript:`, `data:` and `vbscript:` without having to
 * enumerate them, including obfuscations like `java\tscript:` that a blocklist
 * tends to miss.
 */
export function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed === "") return false;

  // Relative paths and fragments stay inside the app.
  if (/^[#/](?![/\\])/.test(trimmed) || /^\.{1,2}\//.test(trimmed)) return true;

  // Anything with a scheme must use one of these three.
  return /^(https?:\/\/|mailto:)/i.test(trimmed);
}

function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

/**
 * The inline constructs, in precedence order.
 *
 * Strong comes before emphasis so `**bold *and* more**` opens as strong rather
 * than matching the inner single star first, and both are lazy so the closest
 * closing delimiter wins. A link destination may contain one level of nested
 * parentheses, which is what makes `javascript:alert(1)` tokenise as a single
 * destination that {@link isSafeHref} can then reject whole.
 */
const INLINE_PATTERN =
  /(\*\*[\s\S]+?\*\*|__[\s\S]+?__|\*[^*\n]+?\*|_[^_\n]+?_|`[^`]+`|\[[^\]]*\]\((?:[^()\s]|\([^()\s]*\))*\))/;

/**
 * Parses the inline markup inside one block of text.
 *
 * Splits on the first construct it recognises and recurses, so emphasis nests
 * inside strong. Anything unrecognised — including a stray `<script>` — falls
 * through to a text node.
 */
export function parseInline(source: string): InlineNode[] {
  if (source === "") return [];

  const nodes: InlineNode[] = [];
  let rest = source;

  while (rest !== "") {
    const match = INLINE_PATTERN.exec(rest);
    if (!match || match.index === undefined) {
      nodes.push({ type: "text", value: rest });
      break;
    }

    if (match.index > 0) {
      nodes.push({ type: "text", value: rest.slice(0, match.index) });
    }

    const token = match[0];

    if (token.startsWith("**") || token.startsWith("__")) {
      nodes.push({ type: "strong", children: parseInline(token.slice(2, -2)) });
    } else if (token.startsWith("`")) {
      nodes.push({ type: "inlineCode", value: token.slice(1, -1) });
    } else if (token.startsWith("[")) {
      const split = token.indexOf("](");
      const label = token.slice(1, split);
      const href = token.slice(split + 2, -1);

      if (isSafeHref(href)) {
        nodes.push({
          type: "link",
          href: href.trim(),
          external: isExternal(href),
          children: parseInline(label),
        });
      } else {
        // A rejected destination still owes the reader its label, so the link
        // degrades to the text it was wrapping rather than vanishing.
        nodes.push(...parseInline(label));
      }
    } else {
      nodes.push({ type: "emphasis", children: parseInline(token.slice(1, -1)) });
    }

    rest = rest.slice(match.index + token.length);
  }

  return nodes;
}

function flattenText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
        case "inlineCode":
          return node.value;
        default:
          return flattenText(node.children);
      }
    })
    .join("");
}

/** Parses a Markdown document into blocks. */
export function parseMarkdown(source: string): BlockNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: BlockNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index]!;

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    // Fenced code. Everything inside is literal, including Markdown and HTML.
    const fence = /^```/.exec(line);
    if (fence) {
      const body: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index]!)) {
        body.push(lines[index]!);
        index += 1;
      }
      index += 1; // closing fence
      blocks.push({ type: "code", value: body.join("\n") });
      continue;
    }

    if (/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      index += 1;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1]!.length as HeadingNode["level"];
      const text = heading[2]!.trim();
      blocks.push({ type: "heading", level, id: slugify(text), children: parseInline(text) });
      index += 1;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const body: string[] = [];
      while (index < lines.length && /^\s*>\s?/.test(lines[index]!)) {
        body.push(lines[index]!.replace(/^\s*>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "quote", children: parseInline(body.join(" ").trim()) });
      continue;
    }

    const bullet = /^\s*[-*+]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = !bullet.test(line);
      const marker = ordered ? numbered : bullet;
      const items: InlineNode[][] = [];

      while (index < lines.length && marker.test(lines[index]!)) {
        const text = lines[index]!.replace(marker, "");
        index += 1;

        // Fold indented continuation lines into the item they belong to.
        const continuation: string[] = [text];
        while (
          index < lines.length &&
          lines[index]!.trim() !== "" &&
          /^\s{2,}/.test(lines[index]!) &&
          !marker.test(lines[index]!)
        ) {
          continuation.push(lines[index]!.trim());
          index += 1;
        }

        items.push(parseInline(continuation.join(" ")));
      }

      blocks.push({ type: "list", ordered, items });
      continue;
    }

    // Anything else is a paragraph, running to the next blank line.
    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index]!.trim() !== "" &&
      !/^(#{1,6}\s|```|\s*>\s?)/.test(lines[index]!) &&
      !bullet.test(lines[index]!) &&
      !numbered.test(lines[index]!)
    ) {
      paragraph.push(lines[index]!.trim());
      index += 1;
    }
    blocks.push({ type: "paragraph", children: parseInline(paragraph.join(" ")) });
  }

  return blocks;
}

/** Collects the `h2`/`h3` headings a page's table of contents should list. */
export function buildToc(blocks: BlockNode[]): TocEntry[] {
  return blocks
    .filter((block): block is HeadingNode => block.type === "heading" && (block.level === 2 || block.level === 3))
    .map((heading) => ({
      id: heading.id,
      level: heading.level as 2 | 3,
      text: flattenText(heading.children),
    }));
}
