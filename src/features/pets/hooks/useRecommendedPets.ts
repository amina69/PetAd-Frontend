import { useQuery } from "@tanstack/react-query";
import { petService } from "../../../api/petService";
import { queryKeys } from "../../../lib/queryKeys";
import { STALE_TIME } from "../../../lib/staleTime";
import type { ApiError } from "../../../lib/api-errors";
import type { RecommendedPet } from "../../../types/pet";

export const MIN_RECOMMENDED_PETS = 3;
export const DEFAULT_RECOMMENDED_LIMIT = 8;

export interface UseRecommendedPetsOptions {
  petId?: string | number;
  limit?: number;
  enabled?: boolean;
}

export interface UseRecommendedPetsResult {
  recommendations: RecommendedPet[];
  pets: RecommendedPet[];
  data: RecommendedPet[];
  isLoading: boolean;
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  error: ApiError | null;
  refetch: ReturnType<typeof useQuery<RecommendedPet[], ApiError>>["refetch"];
  hasEnoughRecommendations: boolean;
}

export function useRecommendedPets(
  options: UseRecommendedPetsOptions = {},
): UseRecommendedPetsResult {
  const { petId, limit = DEFAULT_RECOMMENDED_LIMIT, enabled = true } = options;
  const normalizedPetId =
    petId === undefined || petId === null || petId === ""
      ? undefined
      : String(petId);

  const query = useQuery<RecommendedPet[], ApiError>({
    queryKey: queryKeys.pets.recommended(normalizedPetId, limit),
    queryFn: () =>
      petService.getRecommendedPets({ petId: normalizedPetId, limit }),
    staleTime: STALE_TIME.PETS,
    enabled,
  });

  const recommendations = query.data ?? [];

  return {
    recommendations,
    pets: recommendations,
    data: recommendations,
    isLoading: query.isLoading,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error ?? null,
    refetch: query.refetch,
    hasEnoughRecommendations: recommendations.length >= MIN_RECOMMENDED_PETS,
  };
}

export default useRecommendedPets;
