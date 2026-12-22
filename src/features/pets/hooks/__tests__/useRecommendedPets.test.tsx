import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../../mocks/server";
import {
  MIN_RECOMMENDED_PETS,
  useRecommendedPets,
} from "../useRecommendedPets";

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useRecommendedPets", () => {
  it("loads recommendations from the API", async () => {
    const { result } = renderHook(() => useRecommendedPets(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.recommendations).toEqual([]);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.recommendations).toHaveLength(6);
    expect(result.current.hasEnoughRecommendations).toBe(true);
    expect(result.current.recommendations[0]).toMatchObject({
      id: "rec-1",
      name: "Bella",
      category: "dog",
    });
  });

  it("passes petId and limit to the request and excludes the current pet", async () => {
    const { result } = renderHook(
      () => useRecommendedPets({ petId: "rec-1", limit: 3 }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.recommendations).toHaveLength(3);
    expect(result.current.recommendations.map((pet) => pet.id)).toEqual([
      "rec-2",
      "rec-3",
      "rec-4",
    ]);
  });

  it("reports too few recommendations", async () => {
    server.use(
      http.get("/api/listings/recommended", () =>
        HttpResponse.json({
          data: [
            {
              id: "one",
              name: "One",
              category: "dog",
              breed: "Mix",
              age: "1yr",
              location: "Lagos",
              imageUrl: "/one.png",
            },
          ],
        }),
      ),
    );

    const { result } = renderHook(() => useRecommendedPets(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.recommendations).toHaveLength(1);
    expect(result.current.hasEnoughRecommendations).toBe(
      1 >= MIN_RECOMMENDED_PETS,
    );
  });

  it("does not fetch when disabled", () => {
    const { result } = renderHook(
      () => useRecommendedPets({ enabled: false }),
      { wrapper: createWrapper() },
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.recommendations).toEqual([]);
  });
});
