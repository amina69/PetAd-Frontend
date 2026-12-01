import { apiClient } from "../lib/api-client";
import type { Pet, PetSummary } from "../types/pet";

export const petService = {
  async getPet(petId: string): Promise<PetSummary> {
    return apiClient.get<PetSummary>(`/pets/${encodeURIComponent(petId)}`);
  },
  searchPets: async (query: string): Promise<Pet[]> => {
    const search = new URLSearchParams({ search: query });
    const response = await apiClient.get<{ data: Pet[] }>(`/listings?${search.toString()}`);
    return response.data;
  },
};
