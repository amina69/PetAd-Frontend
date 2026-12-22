import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  COMPARE_LIMIT_MESSAGE,
  COMPARE_LIST_STORAGE_KEY,
  MAX_COMPARE_PETS,
  parseCompareList,
  useCompareList,
  type ComparePetInput,
} from "../useCompareList";

function makePet(id: string, overrides: Partial<ComparePetInput> = {}): ComparePetInput {
  return {
    id,
    name: `Pet ${id}`,
    imageUrl: `/assets/${id}.png`,
    breed: "Mixed Breed",
    age: "2yrs old",
    location: "Lagos, Nigeria",
    category: "dog",
    size: "Medium",
    temperament: "Friendly",
    fees: "$100 adoption fee",
    ...overrides,
  };
}

describe("useCompareList", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty and persists selected pets", () => {
    const { result } = renderHook(() => useCompareList());
    expect(result.current.pets).toEqual([]);
    expect(result.current.count).toBe(0);

    act(() => {
      result.current.addPet(makePet("a"));
    });

    expect(result.current.count).toBe(1);
    expect(result.current.isSelected("a")).toBe(true);
    expect(
      JSON.parse(localStorage.getItem(COMPARE_LIST_STORAGE_KEY) ?? "[]"),
    ).toHaveLength(1);
  });

  it("prevents a fourth pet and explains the limit", () => {
    const { result } = renderHook(() => useCompareList());

    act(() => {
      result.current.addPet(makePet("a"));
      result.current.addPet(makePet("b"));
      result.current.addPet(makePet("c"));
    });

    expect(result.current.count).toBe(MAX_COMPARE_PETS);
    expect(result.current.isAtLimit).toBe(true);

    let added = true;
    act(() => {
      added = result.current.addPet(makePet("d"));
    });

    expect(added).toBe(false);
    expect(result.current.count).toBe(3);
    expect(result.current.isSelected("d")).toBe(false);
    expect(result.current.limitMessage).toBe(COMPARE_LIMIT_MESSAGE);
  });

  it("toggles, removes, and clears the list", () => {
    const { result } = renderHook(() => useCompareList());

    act(() => {
      result.current.togglePet(makePet("a"));
    });
    expect(result.current.selectedIds).toEqual(["a"]);

    act(() => {
      result.current.togglePet(makePet("a"));
    });
    expect(result.current.pets).toEqual([]);

    act(() => {
      result.current.addPet(makePet("a"));
      result.current.addPet(makePet("b"));
    });
    act(() => {
      result.current.removePet("a");
    });
    expect(result.current.selectedIds).toEqual(["b"]);

    act(() => {
      result.current.clearCompare();
    });
    expect(result.current.pets).toEqual([]);
    expect(localStorage.getItem(COMPARE_LIST_STORAGE_KEY)).toBe("[]");
  });

  it("deduplicates and caps persisted entries when parsing", () => {
    const raw = JSON.stringify([
      makePet("a"),
      makePet("a"),
      makePet("b"),
      makePet("c"),
      makePet("d"),
      { id: "", name: "Invalid" },
      null,
    ]);

    expect(parseCompareList(raw).map((pet) => pet.id)).toEqual(["a", "b", "c"]);
    expect(parseCompareList("not-json")).toEqual([]);
    expect(parseCompareList(null)).toEqual([]);
  });

  it("loads persisted pets on mount and syncs between hook instances", () => {
    localStorage.setItem(
      COMPARE_LIST_STORAGE_KEY,
      JSON.stringify([makePet("a"), makePet("b")]),
    );

    const first = renderHook(() => useCompareList());
    const second = renderHook(() => useCompareList());

    expect(first.result.current.selectedIds).toEqual(["a", "b"]);

    act(() => {
      second.result.current.removePet("a");
    });

    expect(first.result.current.selectedIds).toEqual(["b"]);
  });
});
