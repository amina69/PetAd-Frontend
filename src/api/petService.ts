import { apiClient } from "../lib/api-client";
import type { Pet, RecommendedPet } from "../types/pet";

function readString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function normalizeRecommendedPet(raw: unknown): RecommendedPet | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const id = readString(record, ["id", "_id", "petId"]);
  const name = readString(record, ["name", "petName", "title"]);
  if (!id || !name) return null;

  const species = readString(record, ["species", "category", "petType"]);
  const category = readString(record, ["category", "species", "petType"]) || "other";
  const images = Array.isArray(record.images)
    ? record.images.filter((image): image is string => typeof image === "string")
    : [];
  const owner =
    record.owner && typeof record.owner === "object" && !Array.isArray(record.owner)
      ? (record.owner as Record<string, unknown>)
      : {};
  const age = readString(record, ["age"]);

  return {
    id,
    name,
    species: species || category,
    category: category.toLowerCase(),
    breed: readString(record, ["breed"]),
    age,
    location: readString(record, ["location"]) || readString(owner, ["location"]),
    imageUrl: readString(record, ["imageUrl", "image"]) || images[0] || "",
  };
}

function extractRecommendedList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  for (const key of ["data", "recommendations", "items", "results"]) {
    const value = record[key];
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      const nested = (value as Record<string, unknown>).items;
      if (Array.isArray(nested)) return nested;
    }
  }
  return [];
}

export interface GetRecommendedPetsParams {
  petId?: string;
  limit?: number;
}

export const petService = {
  getPet: async (id: string): Promise<unknown> => apiClient.get(`/listings/${id}`),
  searchPets: async (query: string): Promise<Pet[]> => {
    const search = new URLSearchParams({ search: query });
    const response = await apiClient.get<{ data: Pet[] }>(`/listings?${search.toString()}`);
    return response.data;
  },
  getRecommendedPets: async (
    params: GetRecommendedPetsParams = {},
  ): Promise<RecommendedPet[]> => {
    const search = new URLSearchParams();
    if (params.petId) search.set("petId", params.petId);
    if (params.limit !== undefined) search.set("limit", String(params.limit));
    const query = search.toString();
    const response = await apiClient.get<unknown>(
      `/listings/recommended${query ? `?${query}` : ""}`,
    );
    const seen = new Set<string>();
    const pets: RecommendedPet[] = [];
    for (const raw of extractRecommendedList(response)) {
      const pet = normalizeRecommendedPet(raw);
      if (!pet || seen.has(pet.id)) continue;
      seen.add(pet.id);
      pets.push(pet);
    }
    return params.limit === undefined ? pets : pets.slice(0, params.limit);
  },
};
