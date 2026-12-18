import { useCallback, useEffect, useMemo, useState } from "react";

export const MAX_COMPARE_PETS = 3;
export const MAX_COMPARE = MAX_COMPARE_PETS;
export const COMPARE_LIST_STORAGE_KEY = "petad:compare-list";
export const COMPARE_STORAGE_KEY = COMPARE_LIST_STORAGE_KEY;
export const COMPARE_LIST_CHANGED_EVENT = "petad:compare-list-changed";
export const COMPARE_LIMIT_MESSAGE =
  "You can compare up to 3 pets at a time. Remove one to add another.";

export interface ComparePet {
  id: string;
  name: string;
  imageUrl: string;
  breed: string;
  age: string;
  location: string;
  category: string;
  size: string;
  temperament: string;
  fees: string;
}

export interface ComparePetInput {
  id: string | number;
  name: string;
  imageUrl?: string;
  breed?: string;
  age?: string;
  location?: string;
  category?: string;
  size?: string;
  temperament?: string;
  fees?: string;
}

export type ToggleCompareResult =
  | "added"
  | "removed"
  | "limit"
  | "invalid";

type AddCompareResult = "added" | "exists" | "limit" | "invalid";

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeComparePet(input: unknown): ComparePet | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const record = input as Record<string, unknown>;
  const rawId = record.id;
  const id =
    typeof rawId === "string" || typeof rawId === "number"
      ? String(rawId).trim()
      : "";
  const name = readString(record.name);
  if (!id || !name) return null;

  return {
    id,
    name,
    imageUrl: readString(record.imageUrl),
    breed: readString(record.breed),
    age: readString(record.age),
    location: readString(record.location),
    category: readString(record.category),
    size: readString(record.size),
    temperament: readString(record.temperament),
    fees: readString(record.fees),
  };
}

export function parseCompareList(raw: string | null): ComparePet[] {
  if (!raw) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const pets: ComparePet[] = [];
  for (const entry of value) {
    const pet = normalizeComparePet(entry);
    if (!pet || seen.has(pet.id)) continue;
    seen.add(pet.id);
    pets.push(pet);
    if (pets.length >= MAX_COMPARE_PETS) break;
  }
  return pets;
}

function readCompareList(): ComparePet[] {
  if (typeof window === "undefined") return [];
  try {
    return parseCompareList(
      window.localStorage.getItem(COMPARE_LIST_STORAGE_KEY),
    );
  } catch {
    return [];
  }
}

function writeCompareList(pets: ComparePet[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      COMPARE_LIST_STORAGE_KEY,
      JSON.stringify(pets),
    );
    window.dispatchEvent(new Event(COMPARE_LIST_CHANGED_EVENT));
  } catch {
    return;
  }
}

export function useCompareList() {
  const [pets, setPets] = useState<ComparePet[]>(readCompareList);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      setPets(readCompareList());
      setLimitMessage(null);
    };
    window.addEventListener(COMPARE_LIST_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(COMPARE_LIST_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const addPetInternal = useCallback((pet: ComparePetInput): AddCompareResult => {
    const normalized = normalizeComparePet(pet);
    if (!normalized) return "invalid";

    const current = readCompareList();
    if (current.some((item) => item.id === normalized.id)) return "exists";
    if (current.length >= MAX_COMPARE_PETS) {
      setLimitMessage(COMPARE_LIMIT_MESSAGE);
      return "limit";
    }

    const next = [...current, normalized];
    writeCompareList(next);
    setPets(next);
    setLimitMessage(null);
    return "added";
  }, []);

  const addPet = useCallback(
    (pet: ComparePetInput): boolean => {
      const result = addPetInternal(pet);
      return result === "added" || result === "exists";
    },
    [addPetInternal],
  );

  const removePet = useCallback((id: string | number): void => {
    const normalizedId = String(id);
    const next = readCompareList().filter((pet) => pet.id !== normalizedId);
    writeCompareList(next);
    setPets(next);
    setLimitMessage(null);
  }, []);

  const clearCompare = useCallback((): void => {
    writeCompareList([]);
    setPets([]);
    setLimitMessage(null);
  }, []);

  const togglePet = useCallback(
    (pet: ComparePetInput): ToggleCompareResult => {
      const normalizedId = String(pet.id);
      const current = readCompareList();
      if (current.some((item) => item.id === normalizedId)) {
        removePet(normalizedId);
        return "removed";
      }
      const result = addPetInternal(pet);
      return result === "exists" ? "added" : result;
    },
    [addPetInternal, removePet],
  );

  const isSelected = useCallback(
    (id: string | number): boolean =>
      pets.some((pet) => pet.id === String(id)),
    [pets],
  );

  const selectedIds = useMemo(
    () => pets.map((pet) => pet.id),
    [pets],
  );

  return {
    pets,
    selectedPets: pets,
    compareList: pets,
    selectedIds,
    count: pets.length,
    maxCompare: MAX_COMPARE_PETS,
    canAdd: pets.length < MAX_COMPARE_PETS,
    isAtLimit: pets.length >= MAX_COMPARE_PETS,
    isSelected,
    addPet,
    removePet,
    togglePet,
    clearCompare,
    clear: clearCompare,
    limitMessage,
    clearLimitMessage: () => setLimitMessage(null),
  };
}

export default useCompareList;
