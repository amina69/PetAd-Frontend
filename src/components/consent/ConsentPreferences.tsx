import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  CONSENT_CATEGORIES,
  allChoices,
  currentChoices,
  defaultChoices,
  writeConsent,
} from "../../lib/consent";
import type { ConsentCategory, ConsentChoices } from "../../lib/consent";

/**
 * Where the policy pages live.
 *
 * Spelled out rather than imported from `src/content/legal`, which arrives with
 * issue #803: this PR stays independent of that one, and the routes agree.
 */
const COOKIE_POLICY_PATH = "/legal/cookies";
const PRIVACY_POLICY_PATH = "/legal/privacy";

/** Copy for each category. `necessary` is explained but cannot be switched off. */
export const CATEGORY_COPY: Record<ConsentCategory, { title: string; description: string }> = {
  necessary: {
    title: "Necessary",
    description:
      "Keeps you signed in and remembers the choice you make here. Always on, because the service cannot work without it.",
  },
  analytics: {
    title: "Analytics",
    description:
      "Aggregate counts of which pages are used and where people get stuck. Event names and properties are restricted to a fixed list, so free text and email addresses cannot be sent.",
  },
  errorTracking: {
    title: "Error tracking",
    description:
      "Sends a report when something breaks, so it can be fixed. Reports are scrubbed of personal data before they leave your browser.",
  },
  performance: {
    title: "Performance",
    description:
      "Measures how long key flows take — opening a listing, funding an escrow — so slow paths can be found.",
  },
};

export interface ConsentPreferencesProps {
  /** Called once a decision is saved, so a banner or dialog can close itself. */
  onSaved?: (choices: ConsentChoices) => void;
  /** Rendered beneath the actions, e.g. a "cancel" control. */
  footer?: ReactNode;
}

/**
 * The per-category consent controls.
 *
 * Shared by the banner's expanded view and the "Manage cookies" dialog, so
 * there is one place where a category can be switched and one place where the
 * decision is written.
 */
export function ConsentPreferences({ onSaved, footer }: ConsentPreferencesProps) {
  const [choices, setChoices] = useState<ConsentChoices>(() => currentChoices());
  const groupId = useId();

  const save = (next: ConsentChoices) => {
    const saved = writeConsent(next);
    setChoices(saved.choices);
    onSaved?.(saved.choices);
  };

  return (
    <div className="consent__preferences" data-testid="consent-preferences">
      <ul className="consent__categories">
        {CONSENT_CATEGORIES.map((category) => {
          const locked = category === "necessary";
          const inputId = `${groupId}-${category}`;

          return (
            <li key={category} className="consent__category">
              <div className="consent__category-control">
                <input
                  type="checkbox"
                  id={inputId}
                  checked={locked ? true : choices[category]}
                  disabled={locked}
                  onChange={(event) =>
                    setChoices((current) => ({ ...current, [category]: event.target.checked }))
                  }
                  data-testid={`consent-toggle-${category}`}
                />
                <label htmlFor={inputId} className="consent__category-title">
                  {CATEGORY_COPY[category].title}
                  {locked ? <span className="consent__always-on"> — always on</span> : null}
                </label>
              </div>
              <p className="consent__category-description">{CATEGORY_COPY[category].description}</p>
            </li>
          );
        })}
      </ul>

      <div className="consent__actions">
        <button
          type="button"
          className="consent__button consent__button--primary"
          onClick={() => save(allChoices())}
          data-testid="consent-accept-all"
        >
          Accept all
        </button>
        <button
          type="button"
          className="consent__button consent__button--secondary"
          onClick={() => save(defaultChoices())}
          data-testid="consent-reject-all"
        >
          Reject all
        </button>
        <button
          type="button"
          className="consent__button consent__button--secondary"
          onClick={() => save(choices)}
          data-testid="consent-save"
        >
          Save my choices
        </button>
      </div>

      <p className="consent__links">
        <Link to={COOKIE_POLICY_PATH}>Cookie policy</Link>
        <span aria-hidden="true"> · </span>
        <Link to={PRIVACY_POLICY_PATH}>Privacy policy</Link>
      </p>

      {footer}
    </div>
  );
}
