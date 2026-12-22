import { Link } from "react-router-dom";
import { ArrowLeft, Scale, Trash2 } from "lucide-react";
import { ResponsiveImage } from "../components/shared/ResponsiveImage";
import { useDocumentMeta } from "../lib/useDocumentMeta";
import {
  MAX_COMPARE_PETS,
  useCompareList,
  type ComparePet,
} from "../features/compare/hooks/useCompareList";

const COMPARE_ROWS = [
  { key: "age", label: "Age" },
  { key: "size", label: "Size" },
  { key: "breed", label: "Breed" },
  { key: "temperament", label: "Temperament" },
  { key: "location", label: "Location" },
  { key: "fees", label: "Fees" },
] as const;

type CompareRowKey = (typeof COMPARE_ROWS)[number]["key"];

function displayValue(pet: ComparePet, key: CompareRowKey): string {
  const value = pet[key].trim();
  return value || "Not specified";
}

function normalizeValue(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export default function ComparePage() {
  const {
    selectedPets,
    count,
    clearCompare,
  } = useCompareList();

  useDocumentMeta({
    title: "Compare Pets Side by Side | PetAd",
    description:
      "Compare up to three pets on age, size, breed, temperament, location, and fees.",
  });

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-8 sm:py-10 dark:bg-gray-950">
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-28 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              to="/listings"
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 transition-colors hover:text-[#0D162B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] dark:text-gray-300 dark:hover:text-white"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to listings
            </Link>
            <div className="flex items-center gap-2">
              <Scale
                size={24}
                className="shrink-0 text-[#E84D2A]"
                aria-hidden="true"
              />
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0D162B] sm:text-3xl dark:text-white">
                Compare pets side by side
              </h1>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-gray-600 dark:text-gray-400">
              Compare up to {MAX_COMPARE_PETS} pets on age, size, breed,
              temperament, location, and fees. Highlighted rows show where
              selected pets differ.
            </p>
          </div>

          {count > 0 ? (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 shadow-sm transition-colors hover:border-[#E84D2A] hover:text-[#E84D2A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              <Trash2 size={16} aria-hidden="true" />
              Clear comparison
            </button>
          ) : null}
        </div>

        {count === 0 ? (
          <div
            data-testid="compare-empty-state"
            className="flex flex-col items-center justify-center rounded-2xl border border-gray-100 bg-white px-6 py-20 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF2E5]">
              <Scale size={30} className="text-[#E84D2A]" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-[#0D162B] dark:text-white">
              No pets selected for comparison
            </h2>
            <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
              Choose up to {MAX_COMPARE_PETS} pets using the Compare checkbox on
              any pet card, then return here to see them side by side.
            </p>
            <Link
              to="/listings"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-[#E84D2A] px-5 text-sm font-bold text-white transition-colors hover:bg-[#d4431f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] focus-visible:ring-offset-2"
            >
              Browse pets
            </Link>
          </div>
        ) : (
          <>
            {count === 1 ? (
              <p
                data-testid="compare-single-hint"
                role="status"
                className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100"
              >
                Add another pet to compare differences side by side.
              </p>
            ) : null}

            <div className="mb-4 flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded border border-amber-300 bg-amber-100"
              />
              Highlighted attributes differ across the selected pets.
            </div>

            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <table
                role="table"
                data-testid="compare-table"
                className="block w-full border-separate border-spacing-y-3 text-left md:table md:border-collapse md:border-spacing-0"
              >
                <caption className="sr-only">
                  Side-by-side comparison of selected pets
                </caption>
                <thead
                  role="rowgroup"
                  className="sr-only md:not-sr-only"
                >
                  <tr role="row">
                    <th
                      scope="col"
                      role="columnheader"
                      className="bg-[#F9FAFB] px-4 py-4 text-sm font-bold text-[#0D162B] md:w-[160px] md:border-b md:border-gray-100 dark:bg-gray-900 dark:text-white dark:md:border-gray-800"
                    >
                      Attribute
                    </th>
                    {selectedPets.map((pet) => (
                      <th
                        key={pet.id}
                        scope="col"
                        role="columnheader"
                        data-testid={`compare-column-${pet.id}`}
                        className="bg-[#F9FAFB] px-4 py-4 align-top md:border-b md:border-gray-100 dark:bg-gray-900 dark:md:border-gray-800"
                      >
                        <div className="flex flex-col items-center gap-2 text-center">
                          {pet.imageUrl ? (
                            <ResponsiveImage
                              src={pet.imageUrl}
                              alt=""
                              width={72}
                              height={72}
                              className="h-[72px] w-[72px] rounded-xl object-cover"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="h-[72px] w-[72px] rounded-xl bg-gray-100 dark:bg-gray-800"
                            />
                          )}
                          <Link
                            to={`/listings/${encodeURIComponent(pet.id)}`}
                            className="text-sm font-bold text-[#0D162B] underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] dark:text-white"
                          >
                            {pet.name}
                          </Link>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody role="rowgroup" className="block md:table-row-group">
                  {COMPARE_ROWS.map((row) => {
                    const values = selectedPets.map((pet) =>
                      displayValue(pet, row.key),
                    );
                    const differs =
                      selectedPets.length > 1 &&
                      new Set(values.map(normalizeValue)).size > 1;

                    return (
                      <tr
                        key={row.key}
                        role="row"
                        data-testid={`compare-row-${row.key}`}
                        data-different={differs ? "true" : "false"}
                        className={`mb-3 block overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm last:mb-0 md:mb-0 md:table-row md:rounded-none md:border-0 md:shadow-none dark:border-gray-800 dark:bg-gray-900 ${
                          differs ? "md:bg-amber-50/40 dark:md:bg-amber-950/20" : ""
                        }`.trim()}
                      >
                        <th
                          scope="row"
                          role="rowheader"
                          className={`block px-4 py-3 text-sm font-bold text-[#0D162B] md:table-cell md:w-[160px] md:border-b md:border-gray-100 dark:text-white dark:md:border-gray-800 ${
                            differs
                              ? "bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
                              : "bg-[#F9FAFB] dark:bg-gray-900"
                          }`.trim()}
                        >
                          {row.label}
                        </th>
                        {selectedPets.map((pet, index) => (
                          <td
                            key={pet.id}
                            role="cell"
                            data-testid={`compare-cell-${row.key}-${pet.id}`}
                            data-different={differs ? "true" : "false"}
                            className={`block px-4 py-3 text-sm md:table-cell md:border-b md:border-gray-100 dark:md:border-gray-800 ${
                              differs
                                ? "bg-amber-50/70 font-semibold text-[#7C2D12] dark:bg-amber-950/30 dark:text-amber-100"
                                : "text-gray-700 dark:text-gray-300"
                            }`.trim()}
                          >
                            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-400 md:hidden">
                              {pet.name}
                            </span>
                            <span>{values[index]}</span>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
