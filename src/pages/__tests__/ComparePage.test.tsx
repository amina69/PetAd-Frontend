import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { COMPARE_LIST_STORAGE_KEY } from "../../features/compare/hooks/useCompareList";
import ComparePage from "../ComparePage";

function seedPets(pets: unknown[]) {
  localStorage.setItem(COMPARE_LIST_STORAGE_KEY, JSON.stringify(pets));
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/compare"]}>
      <ComparePage />
    </MemoryRouter>,
  );
}

const pets = [
  {
    id: "a",
    name: "Bella",
    imageUrl: "/assets/dog.png",
    breed: "German Shepherd",
    age: "4yrs old",
    location: "Lagos, Nigeria",
    category: "dog",
    size: "Large",
    temperament: "Loyal and calm",
    fees: "$150 adoption fee",
  },
  {
    id: "b",
    name: "Bean",
    imageUrl: "/assets/dog_1.png",
    breed: "German Shepherd",
    age: "2yrs old",
    location: "Abuja, Nigeria",
    category: "dog",
    size: "Large",
    temperament: "Playful and social",
    fees: "$130 adoption fee",
  },
];

describe("ComparePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders an empty state with a link back to listings", () => {
    renderPage();

    expect(screen.getByTestId("compare-empty-state")).toBeInTheDocument();
    expect(screen.queryByTestId("compare-table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse pets" })).toHaveAttribute(
      "href",
      "/listings",
    );
  });

  it("renders a semantic table with row and column headers", () => {
    seedPets(pets);
    renderPage();

    const table = screen.getByRole("table", { name: "Side-by-side comparison of selected pets" });
    expect(table).toBeInTheDocument();

    const columnHeaders = within(table).getAllByRole("columnheader");
    expect(columnHeaders).toHaveLength(3);
    expect(columnHeaders[0]).toHaveTextContent("Attribute");
    expect(columnHeaders[1]).toHaveTextContent("Bella");
    expect(columnHeaders[2]).toHaveTextContent("Bean");
    for (const header of columnHeaders) {
      expect(header).toHaveAttribute("scope", "col");
    }

    const rowHeaders = within(table).getAllByRole("rowheader");
    expect(rowHeaders.map((header) => header.textContent)).toEqual([
      "Age",
      "Size",
      "Breed",
      "Temperament",
      "Location",
      "Fees",
    ]);
    for (const header of rowHeaders) {
      expect(header).toHaveAttribute("scope", "row");
    }
  });

  it("renders comparison values and highlights only differing rows", () => {
    seedPets(pets);
    renderPage();

    expect(screen.getByTestId("compare-cell-age-a")).toHaveTextContent("4yrs old");
    expect(screen.getByTestId("compare-cell-age-b")).toHaveTextContent("2yrs old");
    expect(screen.getByTestId("compare-cell-size-a")).toHaveTextContent("Large");
    expect(screen.getByTestId("compare-cell-size-b")).toHaveTextContent("Large");
    expect(screen.getByTestId("compare-cell-breed-a")).toHaveTextContent(
      "German Shepherd",
    );
    expect(screen.getByTestId("compare-cell-temperament-a")).toHaveTextContent(
      "Loyal and calm",
    );
    expect(screen.getByTestId("compare-cell-location-b")).toHaveTextContent(
      "Abuja, Nigeria",
    );
    expect(screen.getByTestId("compare-cell-fees-a")).toHaveTextContent(
      "$150 adoption fee",
    );

    expect(screen.getByTestId("compare-row-age")).toHaveAttribute(
      "data-different",
      "true",
    );
    expect(screen.getByTestId("compare-cell-age-a")).toHaveAttribute(
      "data-different",
      "true",
    );
    expect(screen.getByTestId("compare-cell-age-a").className).toContain(
      "bg-amber-50",
    );
    expect(screen.getByTestId("compare-row-size")).toHaveAttribute(
      "data-different",
      "false",
    );
    expect(screen.getByTestId("compare-cell-size-a")).toHaveAttribute(
      "data-different",
      "false",
    );
    expect(screen.getByTestId("compare-cell-size-b").className).not.toContain(
      "bg-amber-50",
    );
    expect(screen.getByTestId("compare-row-breed")).toHaveAttribute(
      "data-different",
      "false",
    );
  });

  it("shows a hint for one selected pet and clears the comparison", () => {
    seedPets([pets[0]]);
    renderPage();

    expect(screen.getByTestId("compare-single-hint")).toBeInTheDocument();
    expect(screen.getByTestId("compare-table")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear comparison" }));

    expect(screen.getByTestId("compare-empty-state")).toBeInTheDocument();
    expect(screen.queryByTestId("compare-table")).not.toBeInTheDocument();
  });

  it("uses a fallback for missing comparison fields", () => {
    seedPets([
      {
        id: "minimal",
        name: "Minimal",
      },
    ]);
    renderPage();

    expect(screen.getByTestId("compare-cell-size-minimal")).toHaveTextContent(
      "Not specified",
    );
    expect(screen.getByTestId("compare-cell-fees-minimal")).toHaveTextContent(
      "Not specified",
    );
  });
});
