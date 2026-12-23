import type { HTMLAttributes, ReactNode } from "react";

/**
 * The six semantic tones shared by every badge, chip and status pill.
 *
 * These map onto the `--status-badge-*` custom properties in `index.css`, so a
 * theme change there reaches all of them at once.
 */
export type BadgeTone = "gray" | "blue" | "teal" | "green" | "amber" | "red";

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
  /** Semantic colour. Defaults to the neutral `gray`. */
  tone?: BadgeTone;
  /** Optional leading glyph. Decorative: give the badge text meaning instead. */
  icon?: ReactNode;
  /** Gently pulses the pill to draw attention to a changing value. */
  pulse?: boolean;
  children: ReactNode;
}

/**
 * The badge primitive: a small, rounded pill carrying a short label.
 *
 * `Badge` owns the pill's look and nothing else — no status vocabulary, no
 * tooltip, no config lookup. `StatusBadge` layers those on top, which keeps the
 * styling in exactly one place.
 *
 * It deliberately keeps the historical `status-badge` class names. Nine
 * components and fourteen test snapshots already assert on them, and the
 * stylesheet also exposes the same rules under `.badge`, so renaming here would
 * churn a lot of unrelated files to no visual effect.
 */
export function Badge({ tone = "gray", icon, pulse = false, className, children, ...spanProps }: BadgeProps) {
  const classes = ["status-badge", `status-badge--${tone}`, pulse ? "status-badge--pulse" : "", className]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} {...spanProps}>
      {icon ? <span className="status-badge__icon">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
