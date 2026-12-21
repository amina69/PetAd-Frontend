import { describe, it, expect } from "vitest";
import { buildToc, isSafeHref, parseInline, parseMarkdown, slugify } from "../markdown";
import type { HeadingNode, LinkNode, ListNode, ParagraphNode } from "../markdown";

describe("slugify", () => {
  it("lower-cases and dashes a heading", () => {
    expect(slugify("Your Rights")).toBe("your-rights");
  });

  it("ignores inline markup, so a bold heading and a plain one agree", () => {
    expect(slugify("**Your rights**")).toBe(slugify("Your rights"));
  });

  it("uses a link's label, not its destination", () => {
    expect(slugify("See [our policy](https://example.com)")).toBe("see-our-policy");
  });

  it("collapses punctuation runs and trims the edges", () => {
    expect(slugify("  Data we collect — and why!  ")).toBe("data-we-collect-and-why");
  });
});

describe("isSafeHref", () => {
  it.each(["https://example.com", "http://example.com", "mailto:privacy@petad.example", "/legal/terms", "#section-2", "./terms"])(
    "accepts %s",
    (href) => {
      expect(isSafeHref(href)).toBe(true);
    },
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "  javascript:alert(1)  ",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "//evil.example.com",
    "",
    "   ",
  ])("rejects %s", (href) => {
    expect(isSafeHref(href)).toBe(false);
  });
});

describe("parseInline", () => {
  it("reads strong, emphasis and code", () => {
    expect(parseInline("**bold** and *italic* and `code`")).toEqual([
      { type: "strong", children: [{ type: "text", value: "bold" }] },
      { type: "text", value: " and " },
      { type: "emphasis", children: [{ type: "text", value: "italic" }] },
      { type: "text", value: " and " },
      { type: "inlineCode", value: "code" },
    ]);
  });

  it("marks an http link external and a relative one internal", () => {
    const [external] = parseInline("[out](https://example.com)") as LinkNode[];
    const [internal] = parseInline("[in](/legal/terms)") as LinkNode[];
    expect(external!.external).toBe(true);
    expect(internal!.external).toBe(false);
  });

  it("degrades an unsafe link to its label, keeping the words but dropping the href", () => {
    const nodes = parseInline("[click me](javascript:alert(1))");
    expect(nodes.some((node) => node.type === "link")).toBe(false);
    expect(nodes).toEqual([{ type: "text", value: "click me" }]);
  });

  it("treats raw HTML as text", () => {
    expect(parseInline("<script>alert(1)</script>")).toEqual([
      { type: "text", value: "<script>alert(1)</script>" },
    ]);
  });

  it("nests emphasis inside strong", () => {
    expect(parseInline("**bold *and* more**")).toEqual([
      {
        type: "strong",
        children: [
          { type: "text", value: "bold " },
          { type: "emphasis", children: [{ type: "text", value: "and" }] },
          { type: "text", value: " more" },
        ],
      },
    ]);
  });

  it("returns nothing for an empty string", () => {
    expect(parseInline("")).toEqual([]);
  });
});

describe("parseMarkdown", () => {
  it("reads ATX headings and slugs them", () => {
    const [block] = parseMarkdown("## Data we collect") as HeadingNode[];
    expect(block).toMatchObject({ type: "heading", level: 2, id: "data-we-collect" });
  });

  it("joins a wrapped paragraph into one block", () => {
    const blocks = parseMarkdown("One line\nand its continuation.\n\nA second paragraph.");
    expect(blocks).toHaveLength(2);
    expect((blocks[0] as ParagraphNode).children).toEqual([
      { type: "text", value: "One line and its continuation." },
    ]);
  });

  it("reads a bullet list", () => {
    const [list] = parseMarkdown("- first\n- second\n- third") as ListNode[];
    expect(list!.ordered).toBe(false);
    expect(list!.items).toHaveLength(3);
  });

  it("reads an ordered list", () => {
    const [list] = parseMarkdown("1. first\n2. second") as ListNode[];
    expect(list!.ordered).toBe(true);
    expect(list!.items).toHaveLength(2);
  });

  it("folds an indented continuation into its list item", () => {
    const [list] = parseMarkdown("- first item\n  continued here\n- second") as ListNode[];
    expect(list!.items).toHaveLength(2);
    expect(list!.items[0]).toEqual([{ type: "text", value: "first item continued here" }]);
  });

  it("reads a block quote across several lines", () => {
    const blocks = parseMarkdown("> quoted text\n> still quoted");
    expect(blocks[0]).toEqual({
      type: "quote",
      children: [{ type: "text", value: "quoted text still quoted" }],
    });
  });

  it("keeps fenced code literal", () => {
    const blocks = parseMarkdown("```\n<b>not bold</b>\n**not strong**\n```");
    expect(blocks[0]).toEqual({ type: "code", value: "<b>not bold</b>\n**not strong**" });
  });

  it("reads a horizontal rule", () => {
    expect(parseMarkdown("---")[0]).toEqual({ type: "rule" });
  });

  it("ignores blank lines between blocks", () => {
    expect(parseMarkdown("\n\n# Title\n\n\nBody.\n\n")).toHaveLength(2);
  });

  it("returns nothing for empty source", () => {
    expect(parseMarkdown("")).toEqual([]);
    expect(parseMarkdown("   \n\n  ")).toEqual([]);
  });

  it("handles CRLF line endings", () => {
    expect(parseMarkdown("# Title\r\n\r\nBody.")).toHaveLength(2);
  });

  it("never produces an HTML node, whatever the source contains", () => {
    const hostile = [
      "<script>alert(1)</script>",
      "<img src=x onerror=alert(1)>",
      "<iframe src='https://evil.example'></iframe>",
      "<div onclick='alert(1)'>text</div>",
      "<style>body{display:none}</style>",
      "<!-- a comment -->",
      "<svg><use href='#x'/></svg>",
    ].join("\n\n");

    const blocks = parseMarkdown(hostile);
    const types = new Set(blocks.map((block) => block.type));
    // Every one of them is just a paragraph of text.
    expect([...types]).toEqual(["paragraph"]);
  });
});

describe("buildToc", () => {
  it("lists h2 and h3 only", () => {
    const toc = buildToc(
      parseMarkdown("# Title\n\n## Section one\n\n### Detail\n\n#### Too deep\n\n## Section two"),
    );
    expect(toc).toEqual([
      { id: "section-one", level: 2, text: "Section one" },
      { id: "detail", level: 3, text: "Detail" },
      { id: "section-two", level: 2, text: "Section two" },
    ]);
  });

  it("flattens inline markup in the entry text", () => {
    const [entry] = buildToc(parseMarkdown("## Your **rights** and `data`"));
    expect(entry!.text).toBe("Your rights and data");
  });

  it("is empty for a document with no sections", () => {
    expect(buildToc(parseMarkdown("Just a paragraph."))).toEqual([]);
  });
});
