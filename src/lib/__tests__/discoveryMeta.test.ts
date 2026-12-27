import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useDocumentMeta } from "../useDocumentMeta";

describe("discovery route metadata", () => {
  afterEach(() => {
    document
      .querySelectorAll(
        "meta[property^='og:'], meta[name^='twitter:'], meta[name='description'], link[rel='canonical']",
      )
      .forEach((element) => element.remove());
  });

  it("updates title, canonical URL, and social metadata when the route changes", () => {
    const { rerender } = renderHook(
      ({ title, canonical }: { title: string; canonical: string }) =>
        useDocumentMeta({
          title,
          canonical,
          description: "Find a caring home for every pet.",
          ogImage: "https://cdn.petad.example/pet.jpg",
          ogType: "article",
        }),
      {
        initialProps: {
          title: "Pet For Adoption — German Shepard | PetAd",
          canonical: "https://petad.example/listings/1",
        },
      },
    );

    expect(document.title).toBe("Pet For Adoption — German Shepard | PetAd");
    expect(document.querySelector("link[rel='canonical']")).toHaveAttribute(
      "href",
      "https://petad.example/listings/1",
    );
    expect(document.querySelector("meta[property='og:type']")).toHaveAttribute(
      "content",
      "article",
    );

    rerender({
      title: "Saved searches | PetAd",
      canonical: "https://petad.example/saved-searches",
    });

    expect(document.title).toBe("Saved searches | PetAd");
    expect(document.querySelector("link[rel='canonical']")).toHaveAttribute(
      "href",
      "https://petad.example/saved-searches",
    );
    expect(document.querySelector("meta[property='og:title']")).toHaveAttribute(
      "content",
      "Saved searches | PetAd",
    );
  });
});
