import type { HTMLAttributes, ReactNode } from "react";
import type { StatusColorToken, StatusMeta } from "../../lib/statusConfig";
import { Badge } from "./Badge";

export type StatusBadgeColor = StatusColorToken;

type StatusBadgeSpanProps = Omit<HTMLAttributes<HTMLSpanElement>, "color">;

interface StatusBadgeBaseProps extends StatusBadgeSpanProps {
  tooltip?: string;
  pulse?: boolean;
  icon?: ReactNode;
}

/**
 * A badge can either be driven by a config entry (`meta`) or by explicit
 * `color`/`label` props. The union keeps both variants type-safe: passing a
 * `meta` without a `label` is a compile error, and so is the other way round.
 */
type StatusBadgeProps = StatusBadgeBaseProps &
  (
    | { meta: StatusMeta; color?: never; label?: never }
    | { meta?: never; color: StatusBadgeColor; label: string }
  );

/**
 * A status pill, resolved from the shared status config.
 *
 * The pill itself is a {@link Badge}; `StatusBadge` adds what is specific to
 * statuses — the `statusConfig` lookup, the tooltip and the icon convention —
 * so the two stay separable: a filter tag reaches for `Badge` and gets no
 * status vocabulary along with it.
 */
export function StatusBadge({
  color,
  label,
  tooltip,
  pulse = false,
  icon,
  meta,
  className,
  ...spanProps
}: StatusBadgeProps) {
  const Icon = meta?.icon;
  const resolvedColor = meta ? meta.color : (color as StatusBadgeColor);
  const resolvedLabel = meta ? meta.label : (label as string);
  const resolvedTooltip = meta ? meta.description : tooltip;
  const resolvedPulse = meta ? (meta.pulse ?? false) : pulse;
  const resolvedIcon = icon ?? (Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null);

  const badge = (
    <Badge tone={resolvedColor} pulse={resolvedPulse} icon={resolvedIcon} className={className} {...spanProps}>
      {resolvedLabel}
    </Badge>
  );

  if (!resolvedTooltip) {
    return badge;
  }

  return (
    <div className="group relative inline-flex">
      {badge}
      <div className="status-badge__tooltip-wrapper">
        <div className="status-badge__tooltip">{resolvedTooltip}</div>
      </div>
    </div>
  );
}
