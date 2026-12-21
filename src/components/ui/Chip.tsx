import type { HTMLAttributes, ReactNode } from "react";
import type { BadgeTone } from "./Badge";

interface ChipBaseProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color" | "onSelect"> {
  /** Semantic colour, shared with `Badge`. Defaults to `gray`. */
  tone?: BadgeTone;
  /** Optional leading glyph. Decorative. */
  icon?: ReactNode;
  children: ReactNode;
}

/**
 * A chip is either static or removable. Asking for `onRemove` without a
 * `removeLabel` is a compile error: the remove control is icon-only, so without
 * a label it reaches a screen reader as an unnamed button.
 */
export type ChipProps = ChipBaseProps &
  (
    | { onRemove: () => void; removeLabel: string }
    | { onRemove?: never; removeLabel?: never }
  );

/**
 * A compact, removable token — a selected filter, a tag, a chosen breed.
 *
 * Visually a sibling of `Badge`, but interactive: the remove control is a real
 * `<button>`, so it is reachable by keyboard and announced with the label the
 * caller supplies.
 */
export function Chip({ tone = "gray", icon, removeLabel, onRemove, className, children, ...spanProps }: ChipProps) {
  const classes = ["chip", `chip--${tone}`, className].filter(Boolean).join(" ");

  return (
    <span className={classes} data-testid="chip" {...spanProps}>
      {icon ? (
        <span className="chip__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="chip__label">{children}</span>
      {onRemove ? (
        <button type="button" className="chip__remove" aria-label={removeLabel} onClick={onRemove}>
          <svg
            className="chip__remove-glyph"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
