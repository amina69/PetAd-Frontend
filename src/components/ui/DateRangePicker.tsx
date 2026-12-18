import { useId, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "../../hooks/useLocale";

export interface DateRange {
  from?: string;
  to?: string;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseIsoDate(value?: string): { year: number; monthIndex: number; day: number } | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  return {
    year: Number(match[1]),
    monthIndex: Number(match[2]) - 1,
    day: Number(match[3]),
  };
}

function initialMonth(value: DateRange): { year: number; monthIndex: number } {
  const parsed = parseIsoDate(value.from) ?? parseIsoDate(value.to);
  if (parsed) return { year: parsed.year, monthIndex: parsed.monthIndex };
  const now = new Date();
  return { year: now.getFullYear(), monthIndex: now.getMonth() };
}

/** Two native date inputs (YYYY-MM-DD) constrained so `to` is never before `from`. */
export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const id = useId();
  const { language, locale, firstDayOfWeek } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => initialMonth(value));

  const input =
    "rounded-md border border-gray-300 bg-gray-50 px-2 py-1.5 text-sm text-gray-900";

  const weekdays = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      timeZone: "UTC",
    });
    // 2024-01-07 is a Sunday; use it as an anchor to derive all seven names.
    const sunday = Date.UTC(2024, 0, 7);
    return Array.from({ length: 7 }, (_, offset) => {
      const weekdayIndex = (firstDayOfWeek + offset) % 7;
      return formatter.format(new Date(sunday + weekdayIndex * 86_400_000));
    });
  }, [firstDayOfWeek, locale]);

  const calendar = useMemo(() => {
    const firstOfMonth = new Date(
      Date.UTC(visibleMonth.year, visibleMonth.monthIndex, 1),
    );
    const daysInMonth = new Date(
      Date.UTC(visibleMonth.year, visibleMonth.monthIndex + 1, 0),
    ).getUTCDate();
    const leadingBlanks =
      (firstOfMonth.getUTCDay() - firstDayOfWeek + 7) % 7;
    const totalCells = Math.ceil((leadingBlanks + daysInMonth) / 7) * 7;
    const monthLabel = new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(firstOfMonth);
    const fullDate = new Intl.DateTimeFormat(locale, {
      dateStyle: "full",
      timeZone: "UTC",
    });

    const cells: Array<
      | { kind: "blank"; key: string }
      | {
          kind: "day";
          key: string;
          iso: string;
          day: number;
          label: string;
        }
    > = [];

    for (let cell = 0; cell < totalCells; cell += 1) {
      const day = cell - leadingBlanks + 1;
      if (day < 1 || day > daysInMonth) {
        cells.push({ kind: "blank", key: `blank-${cell}` });
        continue;
      }
      const iso = toIsoDate(visibleMonth.year, visibleMonth.monthIndex, day);
      cells.push({
        kind: "day",
        key: iso,
        iso,
        day,
        label: fullDate.format(
          new Date(Date.UTC(visibleMonth.year, visibleMonth.monthIndex, day)),
        ),
      });
    }

    return { monthLabel, cells };
  }, [firstDayOfWeek, locale, visibleMonth]);

  function shiftMonth(delta: number) {
    setVisibleMonth((current) => {
      const next = new Date(Date.UTC(current.year, current.monthIndex + delta, 1));
      return { year: next.getUTCFullYear(), monthIndex: next.getUTCMonth() };
    });
  }

  function selectDay(iso: string) {
    if (!value.from || (value.from && value.to)) {
      onChange({ from: iso });
      return;
    }
    if (iso < value.from) {
      onChange({ from: iso, to: value.from });
      return;
    }
    onChange({ ...value, to: iso });
  }

  return (
    <div className="relative flex flex-wrap items-center gap-2">
      <label htmlFor={`${id}-from`} className="text-sm font-medium text-gray-700">
        From
      </label>
      <input
        id={`${id}-from`}
        type="date"
        lang={language}
        className={input}
        value={value.from ?? ""}
        max={value.to || undefined}
        onChange={(e) => onChange({ ...value, from: e.target.value || undefined })}
      />
      <label htmlFor={`${id}-to`} className="text-sm font-medium text-gray-700">
        To
      </label>
      <input
        id={`${id}-to`}
        type="date"
        lang={language}
        className={input}
        value={value.to ?? ""}
        min={value.from || undefined}
        onChange={(e) => onChange({ ...value, to: e.target.value || undefined })}
      />
      <button
        type="button"
        aria-label="Toggle date calendar"
        aria-expanded={isOpen}
        aria-controls={`${id}-calendar`}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
      >
        <CalendarDays size={16} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={`${id}-calendar`}
          role="dialog"
          aria-label="Date range calendar"
          data-testid="date-range-calendar"
          className="absolute start-0 top-full z-20 mt-2 w-72 rounded-xl border border-gray-200 bg-white p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="rounded-md p-1 text-gray-600 hover:bg-gray-100"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <p className="text-sm font-semibold text-gray-900">{calendar.monthLabel}</p>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="rounded-md p-1 text-gray-600 hover:bg-gray-100"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <table className="w-full border-collapse text-center text-xs">
            <thead>
              <tr>
                {weekdays.map((weekday) => (
                  <th
                    key={weekday}
                    scope="col"
                    className="py-1 font-medium text-gray-500"
                    data-testid="calendar-weekday"
                  >
                    {weekday}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: calendar.cells.length / 7 }, (_, rowIndex) => (
                <tr key={rowIndex}>
                  {calendar.cells
                    .slice(rowIndex * 7, rowIndex * 7 + 7)
                    .map((cell) => {
                      if (cell.kind === "blank") {
                        return <td key={cell.key} className="h-8" aria-hidden="true" />;
                      }
                      const isSelected =
                        cell.iso === value.from || cell.iso === value.to;
                      const isInRange =
                        Boolean(value.from && value.to) &&
                        cell.iso > (value.from ?? "") &&
                        cell.iso < (value.to ?? "");
                      return (
                        <td key={cell.key} className="p-0.5">
                          <button
                            type="button"
                            aria-label={cell.label}
                            aria-pressed={isSelected}
                            onClick={() => selectDay(cell.iso)}
                            className={[
                              "h-8 w-8 rounded-md text-sm transition-colors",
                              isSelected
                                ? "bg-gray-900 font-semibold text-white"
                                : isInRange
                                  ? "bg-gray-100 text-gray-900"
                                  : "text-gray-700 hover:bg-gray-100",
                            ].join(" ")}
                          >
                            {cell.day}
                          </button>
                        </td>
                      );
                    })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
