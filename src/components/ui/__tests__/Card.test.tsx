import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Card, CardBody, CardFooter, CardHeader, CardMedia } from "../Card";

describe("Card", () => {
  it("renders its children", () => {
    render(<Card>Panel contents</Card>);
    expect(screen.getByText("Panel contents")).toBeInTheDocument();
  });

  it("is not interactive by default", () => {
    render(<Card>Contents</Card>);
    expect(screen.getByTestId("card")).not.toHaveClass("card--interactive");
  });

  it("opts into the interactive treatment", () => {
    render(<Card interactive>Contents</Card>);
    expect(screen.getByTestId("card")).toHaveClass("card", "card--interactive");
  });

  it("keeps caller class names alongside its own", () => {
    render(<Card className="w-64">Contents</Card>);
    expect(screen.getByTestId("card")).toHaveClass("card", "w-64");
  });

  it("forwards arbitrary div attributes", () => {
    render(<Card id="pet-42">Contents</Card>);
    expect(screen.getByTestId("card")).toHaveAttribute("id", "pet-42");
  });

  describe("slots", () => {
    it("renders all four, each in its own region", () => {
      render(
        <Card>
          <CardMedia>
            <img src="/simba.jpg" alt="" />
          </CardMedia>
          <CardHeader>
            <h3>Simba</h3>
          </CardHeader>
          <CardBody>A six-month-old tabby.</CardBody>
          <CardFooter>
            <button type="button">Adopt</button>
          </CardFooter>
        </Card>,
      );

      expect(screen.getByTestId("card-media")).toBeInTheDocument();
      expect(screen.getByTestId("card-header")).toContainElement(
        screen.getByRole("heading", { name: "Simba" }),
      );
      expect(screen.getByTestId("card-body")).toHaveTextContent("A six-month-old tabby.");
      expect(screen.getByTestId("card-footer")).toContainElement(
        screen.getByRole("button", { name: "Adopt" }),
      );
    });

    it("works with any subset of the slots", () => {
      render(
        <Card>
          <CardBody>Body only</CardBody>
        </Card>,
      );

      expect(screen.getByTestId("card-body")).toHaveTextContent("Body only");
      expect(screen.queryByTestId("card-header")).toBeNull();
      expect(screen.queryByTestId("card-media")).toBeNull();
      expect(screen.queryByTestId("card-footer")).toBeNull();
    });

    it.each([
      ["Header", CardHeader, "card-header", "card__header"],
      ["Media", CardMedia, "card-media", "card__media"],
      ["Body", CardBody, "card-body", "card__body"],
      ["Footer", CardFooter, "card-footer", "card__footer"],
    ] as const)("%s keeps caller class names alongside its own", (_name, Slot, testId, baseClass) => {
      render(
        <Card>
          <Slot className="pt-0">Contents</Slot>
        </Card>,
      );
      expect(screen.getByTestId(testId)).toHaveClass(baseClass, "pt-0");
    });

    it("is also reachable as a static on Card", () => {
      // `Card.Body` and `CardBody` are the same component, so a caller can pick
      // either style without the two drifting apart.
      expect(Card.Header).toBe(CardHeader);
      expect(Card.Media).toBe(CardMedia);
      expect(Card.Body).toBe(CardBody);
      expect(Card.Footer).toBe(CardFooter);
    });
  });
});
