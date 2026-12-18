import { Link } from "react-router-dom";
import { Trash2, X } from "lucide-react";
import { ResponsiveImage } from "../../../components/shared/ResponsiveImage";
import {
  MAX_COMPARE_PETS,
  useCompareList,
} from "../hooks/useCompareList";

export interface CompareTrayProps {
  className?: string;
}

export function CompareTray({ className = "" }: CompareTrayProps) {
  const {
    selectedPets,
    count,
    removePet,
    clearCompare,
  } = useCompareList();

  if (count === 0) return null;

  return (
    <aside
      aria-label="Compare pets"
      data-testid="compare-tray"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-8px_30px_rgba(13,22,43,0.14)] dark:border-gray-800 dark:bg-gray-950 ${className}`.trim()}
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="shrink-0">
          <p className="text-sm font-bold text-[#0D162B] dark:text-white">
            Compare pets
          </p>
          <p
            data-testid="compare-count"
            className="text-xs font-medium text-gray-500 dark:text-gray-400"
          >
            {count} of {MAX_COMPARE_PETS} selected
          </p>
        </div>

        <ul
          aria-label="Selected pets"
          className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1"
        >
          {selectedPets.map((pet) => (
            <li
              key={pet.id}
              data-testid={`compare-tray-item-${pet.id}`}
              className="flex shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-gray-50 py-1 pe-1 ps-1.5 dark:border-gray-700 dark:bg-gray-900"
            >
              {pet.imageUrl ? (
                <ResponsiveImage
                  src={pet.imageUrl}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full bg-gray-200"
                />
              )}
              <span className="max-w-[110px] truncate text-xs font-semibold text-[#0D162B] dark:text-gray-100">
                {pet.name}
              </span>
              <button
                type="button"
                onClick={() => removePet(pet.id)}
                aria-label={`Remove ${pet.name} from comparison`}
                data-testid={`compare-tray-remove-${pet.id}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-200 hover:text-[#0D162B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] dark:hover:bg-gray-800 dark:hover:text-white"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-[#0D162B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <Trash2 size={16} aria-hidden="true" />
            Clear
          </button>
          <Link
            to="/compare"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#E84D2A] px-4 text-sm font-bold text-white transition-colors hover:bg-[#d4431f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84D2A] focus-visible:ring-offset-2"
          >
            Compare ({count})
          </Link>
        </div>
      </div>
    </aside>
  );
}

export default CompareTray;
