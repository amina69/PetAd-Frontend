import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import {
  COMPARE_LIST_STORAGE_KEY,
  useCompareList,
} from "../../hooks/useCompareList";
import { CompareTray } from "../CompareTray";

function renderTray() {
  return render(
    <MemoryRouter>
      <CompareTray />
    </MemoryRouter>,
  );
}

function seedPets() {
  localStorage.setItem(
    COMPARE_LIST_STORAGE_KEY,
    JSON.stringify([
      {
        id: "a",
        name: "Bella",
        imageUrl: "/assets/dog.png",
        breed: "German Shepherd",
        age: "4yrs old",
        location: "Lagos",
        category: "dog",
        size: "Large",
        temperament: "Loyal",
        fees: "$150 adoption fee",
      },
      {
        id: "b",
        name: "Milo",
        imageUrl: "/assets/cat.png",
        breed: "Tabby",
        age: "2yrs old",
        location: "Ikeja",
        category: "cat",
        size: "Medium",
        temperament: "Curious",
        fees: "$90 adoption fee",
      },
    ]),
  );
}

describe("CompareTray", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("is hidden when no pets are selected", () => {
    renderTray();
    expect(screen.queryByTestId("compare-tray")).not.toBeInTheDocument();
  });

  it("shows selected pets, links to compare, and removes a pet", () => {
    seedPets();
    renderTray();

    expect(screen.getByTestId("compare-tray")).toBeInTheDocument();
    expect(screen.getByTestId("compare-count")).toHaveTextContent(
      "2 of 3 selected",
    );
    expect(screen.getByTestId("compare-tray-item-a")).toHaveTextContent("Bella");
    expect(screen.getByTestId("compare-tray-item-b")).toHaveTextContent("Milo");
    expect(screen.getByRole("link", { name: "Compare (2)" })).toHaveAttribute(
      "href",
      "/compare",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Remove Bella from comparison" }),
    );

    expect(screen.queryByTestId("compare-tray-item-a")).not.toBeInTheDocument();
    expect(screen.getByTestId("compare-count")).toHaveTextContent(
      "1 of 3 selected",
    );
    expect(screen.getByRole("link", { name: "Compare (1)" })).toBeInTheDocument();
  });

  it("clears all selected pets from the tray", () => {
    seedPets();
    renderTray();

    fireEvent.click(screen.getByRole("button", { name: /^Clear$/ }));

    expect(screen.queryByTestId("compare-tray")).not.toBeInTheDocument();
    expect(localStorage.getItem(COMPARE_LIST_STORAGE_KEY)).toBe("[]");
  });

  it("reflects changes made through the hook", () => {
    const hook = renderHookWithTray();

    expect(screen.queryByTestId("compare-tray")).not.toBeInTheDocument();

    act(() => {
      hook.current.addPet({
        id: "c",
        name: "Kiwi",
        imageUrl: "/assets/parrot.png",
        breed: "Parrot",
        age: "1yr old",
        location: "Lekki",
        category: "bird",
        size: "Small",
        temperament: "Social",
        fees: "$75 adoption fee",
      });
    });

    expect(screen.getByTestId("compare-tray-item-c")).toHaveTextContent("Kiwi");
  });
});

function renderHookWithTray() {
  let hookResult: ReturnType<typeof useCompareList> | null = null;

  function Harness() {
    hookResult = useCompareList();
    return <CompareTray />;
  }

  render(
    <MemoryRouter>
      <Harness />
    </MemoryRouter>,
  );

  return {
    get current() {
      if (!hookResult) throw new Error("Hook did not render");
      return hookResult;
    },
  };
}
