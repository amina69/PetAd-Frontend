import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Markdown } from "../Markdown";

describe("Markdown", () => {
  it("renders headings with anchor ids", () => {
    const { container } = render(<Markdown>{"## Data we collect"}</Markdown>);
    const heading = screen.getByRole("heading", { level: 2, name: "Data we collect" });
    expect(heading).toHaveAttribute("id", "data-we-collect");
    expect(container.querySelector("#data-we-collect")).toBe(heading);
  });

  it("renders paragraphs, lists and quotes", () => {
    render(<Markdown>{"A paragraph.\n\n- one\n- two\n\n> a quote"}</Markdown>);
    expect(screen.getByText("A paragraph.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("a quote").tagName).toBe("BLOCKQUOTE");
  });

  it("renders strong and emphasis as real elements", () => {
    render(<Markdown>{"**bold** and *italic*"}</Markdown>);
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("italic").tagName).toBe("EM");
  });

  it("opens external links in a new tab, with the opener severed", () => {
    render(<Markdown>{"[example](https://example.com)"}</Markdown>);
    const link = screen.getByRole("link", { name: "example" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("keeps internal links in the same tab", () => {
    render(<Markdown>{"[terms](/legal/terms)"}</Markdown>);
    const link = screen.getByRole("link", { name: "terms" });
    expect(link).toHaveAttribute("href", "/legal/terms");
    expect(link).not.toHaveAttribute("target");
  });

  // The acceptance criterion for issue #803.
  describe("raw HTML is rendered inert", () => {
    it("shows a script tag as visible text and never executes it", () => {
      const { container } = render(<Markdown>{"<script>window.pwned = true</script>"}</Markdown>);

      expect(container.querySelector("script")).toBeNull();
      expect(screen.getByTestId("markdown")).toHaveTextContent("<script>window.pwned = true</script>");
      expect((window as unknown as Record<string, unknown>).pwned).toBeUndefined();
    });

    it("shows an onerror image as text rather than creating an element", () => {
      const { container } = render(<Markdown>{"<img src=x onerror=alert(1)>"}</Markdown>);
      expect(container.querySelector("img")).toBeNull();
      expect(screen.getByTestId("markdown")).toHaveTextContent("<img src=x onerror=alert(1)>");
    });

    it.each([
      ["<iframe src='https://evil.example'></iframe>", "iframe"],
      ["<style>body{display:none}</style>", "style"],
      ["<object data='x'></object>", "object"],
      ["<embed src='x'>", "embed"],
      ["<form action='https://evil.example'><input name='p'></form>", "form"],
      ["<a href='javascript:alert(1)'>click</a>", "a"],
    ])("renders %s without producing a <%s> element", (source, tag) => {
      const { container } = render(<Markdown>{source}</Markdown>);
      expect(container.querySelector(tag)).toBeNull();
    });

    it("keeps raw HTML inert inside a list item", () => {
      const { container } = render(<Markdown>{"- <script>alert(1)</script>"}</Markdown>);
      expect(container.querySelector("script")).toBeNull();
      expect(screen.getByRole("listitem")).toHaveTextContent("<script>alert(1)</script>");
    });

    it("keeps raw HTML inert inside a heading", () => {
      const { container } = render(<Markdown>{"## <img src=x onerror=alert(1)>"}</Markdown>);
      expect(container.querySelector("img")).toBeNull();
      expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    });

    it("drops an unsafe link destination but keeps its words", () => {
      render(<Markdown>{"[click me](javascript:alert(1))"}</Markdown>);
      expect(screen.queryByRole("link")).toBeNull();
      expect(screen.getByTestId("markdown")).toHaveTextContent("click me");
    });

    it("rejects a protocol-relative destination, which could leave the site silently", () => {
      render(<Markdown>{"[go](//evil.example.com)"}</Markdown>);
      expect(screen.queryByRole("link")).toBeNull();
    });

    it("keeps HTML in a fenced block literal", () => {
      const { container } = render(<Markdown>{"```\n<b>not bold</b>\n```"}</Markdown>);
      expect(container.querySelector("b")).toBeNull();
      expect(container.querySelector("pre")).toHaveTextContent("<b>not bold</b>");
    });
  });

  it("renders nothing but its wrapper for empty source", () => {
    render(<Markdown>{""}</Markdown>);
    expect(screen.getByTestId("markdown")).toBeEmptyDOMElement();
  });

  it("keeps caller class names alongside its own", () => {
    render(<Markdown className="prose">{"Text."}</Markdown>);
    expect(screen.getByTestId("markdown")).toHaveClass("markdown", "prose");
  });
});
