import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Pet } from "../PetCard";
import { PetCard } from "../PetCard";
import {
  COMPARE_LIMIT_MESSAGE,
  COMPARE_LIST_STORAGE_KEY,
} from "../../../features/compare/hooks/useCompareList";

const basePet: Omit<Pet, "id" | "name"> = {
  breed: "Mixed Breed",
  age: "2yrs old",
  location: "Lagos, Nigeria",
  category: "dog",
  imageUrl: "/assets/dog.png",
  size: "Medium",
  temperament: "Friendly",
  fees: "$100 adoption fee",
  isFavourite: false,
  isInterested: false,
};

const pets: Pet[] = [
  { ...basePet, id: "a", name: "Bella" },
  { ...basePet, id: "b", name: "Milo", category: "cat" },
  { ...basePet, id: "c", name: "Kiwi", category: "bird" },
  { ...basePet, id: "d", name: "Rex" },
];

function renderCards() {
  return render(
    <div>
      {pets.map((pet) => (
        <PetCard
          key={pet.id}
          pet={pet}
          onToggleFavourite={vi.fn()}
          onToggleInterested={vi.fn()}
        />
      ))}
    </div>,
  );
}

describe("PetCard compare selection", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("selects and persists up to three pets via checkboxes", () => {
    renderCards();

    const checkboxes = pets.map((pet) =>
      screen.getByTestId(`compare-checkbox-${pet.id}`),
    );
    expect(checkboxes).toHaveLength(4);
    for (const checkbox of checkboxes) {
      expect(checkbox).not.toBeChecked();
    }

    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(checkboxes[2]);

    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).toBeChecked();
    expect(checkboxes[2]).toBeChecked();
    expect(checkboxes[3]).not.toBeChecked();
    expect(
      JSON.parse(localStorage.getItem(COMPARE_LIST_STORAGE_KEY) ?? "[]"),
    ).toHaveLength(3);
  });

  it("explains the limit when a fourth pet is selected", () => {
    renderCards();

    fireEvent.click(screen.getByTestId("compare-checkbox-a"));
    fireEvent.click(screen.getByTestId("compare-checkbox-b"));
    fireEvent.click(screen.getByTestId("compare-checkbox-c"));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const fourth = screen.getByTestId("compare-checkbox-d");
    fireEvent.click(fourth);

    expect(fourth).not.toBeChecked();
    expect(screen.getByTestId("compare-limit-d")).toHaveTextContent(
      COMPARE_LIMIT_MESSAGE,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(COMPARE_LIMIT_MESSAGE);
    expect(
      JSON.parse(localStorage.getItem(COMPARE_LIST_STORAGE_KEY) ?? "[]"),
    ).toHaveLength(3);
  });

  it("restores selected state from persisted storage", () => {
    localStorage.setItem(
      COMPARE_LIST_STORAGE_KEY,
      JSON.stringify([
        {
          id: "b",
          name: "Milo",
          imageUrl: "/assets/dog.png",
          breed: "Mixed Breed",
          age: "2yrs old",
          location: "Lagos, Nigeria",
          category: "cat",
          size: "Medium",
          temperament: "Friendly",
          fees: "$100 adoption fee",
        },
      ]),
    );

    renderCards();

    expect(screen.getByTestId("compare-checkbox-b")).toBeChecked();
    expect(screen.getByTestId("compare-checkbox-a")).not.toBeChecked();
  });
});
