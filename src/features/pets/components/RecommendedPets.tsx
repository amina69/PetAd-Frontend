import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ResponsiveImage } from "../../../components/shared/ResponsiveImage";
import { Skeleton } from "../../../components/ui/Skeleton";
import { isAnalyticsEnabled, trackEvent } from "../../../lib/analytics";
import type { RecommendedPet, RecommendationSurface } from "../../../types/pet";
import {
  DEFAULT_RECOMMENDED_LIMIT,
  MIN_RECOMMENDED_PETS,
  useRecommendedPets,
} from "../hooks/useRecommendedPets";

export interface RecommendedPetsProps {
  petId?: string | number;
  title?: string;
  surface?: RecommendationSurface;
  limit?: number;
  enabled?: boolean;
  className?: string;
}

function normalizeSurface(surface: RecommendationSurface | undefined): "dashboard" | "pet_detail" {
  return surface === "pet_detail" || surface === "petDetail"
    ? "pet_detail"
    : "dashboard";
}

function normalizeCategory(category: string): string {
  const normalized = category
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_\-/.]/g, "_")
    .slice(0, 64);
  return normalized || "other";
}

function trackRecommendationClick(
  pet: RecommendedPet,
  surface: "dashboard" | "pet_detail",
): void {
  if (!isAnalyticsEnabled()) return;
  trackEvent("recommendation_clicked", {
    petCategory: normalizeCategory(pet.category || pet.species),
    surface,
  });
}

function RecommendedPetCard({
  pet,
  surface,
}: {
  pet: RecommendedPet;
  surface: "dashboard" | "pet_detail";
}) {
  const category = normalizeCategory(pet.category || pet.species);
  const subtitle = [pet.breed, pet.age].filter(Boolean).join(" · ");

  return (
    <li className="w-[220px] shrink-0 snap-start sm:w-[240px]">
      <Link
        to={`/listings/${encodeURIComponent(pet.id)}`}
        onClick={() => trackRecommendationClick(pet, surface)}
        data-testid={`recommended-pet-${pet.id}`}
        data-analytics-event="recommendation_clicked"
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white text-start shadow-sm transition hover:-translate-y-0.5 hover:border-[#E84D2A]/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
          {pet.imageUrl ? (
            <ResponsiveImage
              src={pet.imageUrl}
              alt={pet.name}
              width={320}
              height={240}
              sizes="(min-width: 640px) 240px, 220px"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
              No photo
            </div>
          )}
          <span className="absolute start-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold capitalize text-[#0D162B] shadow-sm">
            {category}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3 className="truncate text-sm font-bold text-[#0D162B]">{pet.name}</h3>
          <p className="truncate text-xs text-gray-500">
            {subtitle || "Pet for adoption"}
          </p>
          {pet.location ? (
            <p className="truncate text-xs text-gray-400">{pet.location}</p>
          ) : null}
        </div>
      </Link>
    </li>
  );
}

function RecommendedPetsSkeleton() {
  return (
    <div
      data-testid="recommended-pets-skeleton"
      role="status"
      aria-label="Loading recommendations"
      className="flex gap-4 overflow-hidden"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="w-[220px] shrink-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm sm:w-[240px]"
        >
          <Skeleton variant="card" height={165} className="rounded-none" />
          <div className="flex flex-col gap-2 p-3">
            <Skeleton height={14} width="70%" />
            <Skeleton height={12} width="55%" />
            <Skeleton height={12} width="40%" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RecommendedPets({
  petId,
  title,
  surface = "dashboard",
  limit = DEFAULT_RECOMMENDED_LIMIT,
  enabled = true,
  className = "",
}: RecommendedPetsProps) {
  const headingId = useId();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const normalizedSurface = normalizeSurface(surface);
  const {
    recommendations,
    isLoading,
    isError,
  } = useRecommendedPets({ petId, limit, enabled });
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    if (scroller.scrollWidth === 0 && scroller.clientWidth === 0) {
      setCanScrollLeft(false);
      setCanScrollRight(recommendations.length > MIN_RECOMMENDED_PETS);
      return;
    }
    const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    setCanScrollLeft(scroller.scrollLeft > 2);
    setCanScrollRight(scroller.scrollLeft < maxScroll - 2);
  }, [recommendations.length]);

  useEffect(() => {
    if (isLoading) return;
    updateScrollState();
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateScrollState)
        : null;
    observer?.observe(scroller);
    return () => {
      scroller.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      observer?.disconnect();
    };
  }, [isLoading, recommendations.length, updateScrollState]);

  const scrollByCards = useCallback((direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const step = Math.max(260, Math.round(scroller.clientWidth * 0.8)) * direction;
    if (typeof scroller.scrollBy === "function") {
      scroller.scrollBy({ left: step, behavior: "smooth" });
      return;
    }
    scroller.scrollLeft = Math.max(0, scroller.scrollLeft + step);
  }, []);

  const scrollToEdge = useCallback((edge: "start" | "end") => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const left = edge === "start" ? 0 : scroller.scrollWidth;
    if (typeof scroller.scrollTo === "function") {
      scroller.scrollTo({ left, behavior: "smooth" });
      return;
    }
    scroller.scrollLeft = left;
  }, []);

  const handleScrollerKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollByCards(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollByCards(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        scrollToEdge("start");
      } else if (event.key === "End") {
        event.preventDefault();
        scrollToEdge("end");
      }
    },
    [scrollByCards, scrollToEdge],
  );

  if (isError) return null;
  if (!isLoading && recommendations.length < MIN_RECOMMENDED_PETS) return null;

  const heading =
    title ?? (normalizedSurface === "pet_detail" ? "You may also like" : "Recommended for you");

  return (
    <section
      aria-labelledby={headingId}
      data-testid="recommended-pets"
      className={`bg-white py-8 sm:py-10 ${className}`.trim()}
    >
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2">
            <Sparkles size={20} className="shrink-0 text-[#E84D2A]" aria-hidden="true" />
            <h2
              id={headingId}
              className="truncate text-[20px] font-bold text-[#0D162B] sm:text-[22px]"
            >
              {heading}
            </h2>
          </div>
          {!isLoading ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden text-xs font-medium text-gray-500 sm:inline">
                Scroll to explore
              </span>
              <button
                type="button"
                onClick={() => scrollByCards(-1)}
                disabled={!canScrollLeft}
                aria-label="Scroll recommendations left"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-[#0D162B] shadow-sm transition hover:border-[#E84D2A] hover:text-[#E84D2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollByCards(1)}
                disabled={!canScrollRight}
                aria-label="Scroll recommendations right"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-[#0D162B] shadow-sm transition hover:border-[#E84D2A] hover:text-[#E84D2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <RecommendedPetsSkeleton />
        ) : (
          <div className="relative">
            {canScrollLeft ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-0 z-10 w-8 bg-gradient-to-r from-white to-transparent"
              />
            ) : null}
            {canScrollRight ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 end-0 z-10 w-8 bg-gradient-to-l from-white to-transparent"
              />
            ) : null}
            <div
              ref={scrollerRef}
              tabIndex={0}
              role="group"
              aria-label="Recommended pets scroller"
              aria-describedby={headingId}
              onKeyDown={handleScrollerKeyDown}
              data-testid="recommended-pets-scroller"
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-hidden pb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] focus-visible:ring-offset-2"
              style={{ scrollbarWidth: "thin" }}
            >
              <ul className="flex w-max gap-4">
                {recommendations.map((pet) => (
                  <RecommendedPetCard
                    key={pet.id}
                    pet={pet}
                    surface={normalizedSurface}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default RecommendedPets;
