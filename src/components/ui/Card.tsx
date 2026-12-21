import type { HTMLAttributes, ReactNode } from "react";

type DivProps = HTMLAttributes<HTMLDivElement>;

export interface CardProps extends DivProps {
  /** Lifts the card and adds a hover shadow. For cards that link somewhere. */
  interactive?: boolean;
  children: ReactNode;
}

/**
 * The surface every panel in the app sits on.
 *
 * `Card` is a container only — it brings the border, radius, background and
 * padding rhythm, and leaves the arrangement to its slots. Compose it from
 * `CardMedia`, `CardHeader`, `CardBody` and `CardFooter` in whatever order the
 * design calls for; each is optional and each is a plain element, so a caller
 * can still reach for `className` when a one-off needs it.
 *
 * @example
 * <Card interactive>
 *   <CardMedia><img src={pet.photo} alt="" /></CardMedia>
 *   <CardHeader>
 *     <h3>{pet.name}</h3>
 *     <Badge tone="green">{t("pet.available")}</Badge>
 *   </CardHeader>
 *   <CardBody>{pet.summary}</CardBody>
 *   <CardFooter><SubmitButton>{t("pet.adopt")}</SubmitButton></CardFooter>
 * </Card>
 */
export function Card({ interactive = false, className, children, ...divProps }: CardProps) {
  const classes = ["card", interactive ? "card--interactive" : "", className].filter(Boolean).join(" ");

  return (
    <div className={classes} data-testid="card" {...divProps}>
      {children}
    </div>
  );
}

/** Title row. Lays its children out side by side, so a badge can sit beside a heading. */
export function CardHeader({ className, children, ...divProps }: DivProps) {
  return (
    <div className={["card__header", className].filter(Boolean).join(" ")} data-testid="card-header" {...divProps}>
      {children}
    </div>
  );
}

/**
 * Edge-to-edge media well, clipped to the card's corners.
 *
 * Reserves a 16:9 box so an image that has not arrived yet does not collapse
 * the card and then push the rest of the page down once it loads.
 */
export function CardMedia({ className, children, ...divProps }: DivProps) {
  return (
    <div className={["card__media", className].filter(Boolean).join(" ")} data-testid="card-media" {...divProps}>
      {children}
    </div>
  );
}

/** The card's main content. */
export function CardBody({ className, children, ...divProps }: DivProps) {
  return (
    <div className={["card__body", className].filter(Boolean).join(" ")} data-testid="card-body" {...divProps}>
      {children}
    </div>
  );
}

/** Actions and metadata, divided from the body by a hairline rule. */
export function CardFooter({ className, children, ...divProps }: DivProps) {
  return (
    <div className={["card__footer", className].filter(Boolean).join(" ")} data-testid="card-footer" {...divProps}>
      {children}
    </div>
  );
}

Card.Header = CardHeader;
Card.Media = CardMedia;
Card.Body = CardBody;
Card.Footer = CardFooter;
