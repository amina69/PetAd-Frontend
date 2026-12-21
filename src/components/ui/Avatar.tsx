import { useEffect, useState } from "react";
import type { HTMLAttributes } from "react";

/** Avatar sizes, in the same scale used across the listing and profile views. */
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /**
   * The person or pet the avatar stands for. Used for the initials fallback and
   * as the accessible name, so it should be a display name rather than an id.
   */
  name: string;
  /** Portrait to show. When absent, broken or still loading, initials show instead. */
  src?: string | null;
  /** Size step. Defaults to `md` (40px). */
  size?: AvatarSize;
  /**
   * Hides the avatar from assistive technology. Use when the adjacent text
   * already names the same person, so a screen reader does not hear it twice.
   */
  decorative?: boolean;
}

/**
 * Derives up to two initials from a display name.
 *
 * Takes the first letter of the first and last whitespace-separated words, so
 * "Ada Lovelace" gives "AL" and "Ada" gives "A". Returns an empty string for a
 * name with no alphanumeric characters, which the caller renders as a neutral
 * placeholder glyph.
 */
export function getInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);

  if (words.length === 0) return "";
  const first = words[0]!;
  const last = words.length > 1 ? words[words.length - 1]! : "";
  return `${[...first][0] ?? ""}${[...last][0] ?? ""}`.toUpperCase();
}

/**
 * A fixed-size portrait that degrades to initials.
 *
 * The frame carries the size, not the image, so the initials and the portrait
 * occupy exactly the same box. A portrait that 404s therefore swaps to initials
 * without moving anything around it — the behaviour issue #764 asks for.
 */
export function Avatar({
  name,
  src,
  size = "md",
  decorative = false,
  className,
  ...spanProps
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  // A new portrait deserves a fresh attempt, even if the previous one broke.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const showImage = Boolean(src) && !failed;
  const initials = getInitials(name);
  const classes = ["avatar", `avatar--${size}`, className].filter(Boolean).join(" ");

  const labelling = decorative ? { "aria-hidden": true as const } : { role: "img", "aria-label": name };

  return (
    <span className={classes} data-testid="avatar" {...labelling} {...spanProps}>
      <span className="avatar__initials" aria-hidden="true" data-testid="avatar-initials">
        {initials || "?"}
      </span>
      {showImage ? (
        <img
          className="avatar__image"
          src={src as string}
          alt=""
          loading="lazy"
          decoding="async"
          data-testid="avatar-image"
          onError={() => setFailed(true)}
        />
      ) : null}
    </span>
  );
}
