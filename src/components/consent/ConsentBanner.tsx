import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { acceptAll, hasDecided, rejectAll, subscribeConsent } from "../../lib/consent";
import { ConsentPreferences } from "./ConsentPreferences";

/**
 * Subscribes to the consent store for `useSyncExternalStore`.
 *
 * Going through the store rather than local state means a decision made in the
 * "Manage cookies" dialog — or in another tab — closes the banner too.
 */
function subscribe(onChange: () => void): () => void {
  return subscribeConsent(onChange);
}

function getSnapshot(): boolean {
  return hasDecided();
}

/** On the server there is no storage, so there is no decision to have read. */
function getServerSnapshot(): boolean {
  return true;
}

export interface ConsentBannerProps {
  /** Starts the banner in its expanded, per-category view. For stories and tests. */
  defaultExpanded?: boolean;
}

/**
 * Asks for consent, once, until a decision is made.
 *
 * The banner is non-blocking by design: it does not trap focus or cover the
 * page, because refusing is a legitimate answer and the site has to stay usable
 * while the question is open. What enforces the policy is not this component
 * but {@link isGranted} in `lib/consent` — nothing non-essential runs until a
 * category is granted, whether or not the banner has been dismissed.
 */
export function ConsentBanner({ defaultExpanded = false }: ConsentBannerProps) {
  const decided = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Moving focus to the banner lets a screen reader and a keyboard user reach
  // the choice straight away, without hunting for it at the end of the page.
  useEffect(() => {
    if (!decided) headingRef.current?.focus();
  }, [decided]);

  if (decided) return null;

  return (
    <section
      className="consent-banner"
      // A region rather than a dialog: it does not trap focus, and announcing
      // it as a dialog would promise modal behaviour it deliberately lacks.
      role="region"
      aria-labelledby="consent-banner-heading"
      data-testid="consent-banner"
    >
      <div className="consent-banner__inner">
        <h2
          className="consent-banner__heading"
          id="consent-banner-heading"
          ref={headingRef}
          tabIndex={-1}
        >
          Your choice about cookies
        </h2>

        <p className="consent-banner__body">
          We use what the service needs to work. Analytics, error tracking and performance
          measurement stay switched off unless you turn them on, and you can change your mind at
          any time from <strong>Manage cookies</strong> in the footer.
        </p>

        {expanded ? (
          <ConsentPreferences
            footer={
              <button
                type="button"
                className="consent__button consent__button--link"
                onClick={() => setExpanded(false)}
                data-testid="consent-collapse"
              >
                Back
              </button>
            }
          />
        ) : (
          <div className="consent__actions">
            <button
              type="button"
              className="consent__button consent__button--primary"
              onClick={() => acceptAll()}
              data-testid="consent-banner-accept"
            >
              Accept all
            </button>
            <button
              type="button"
              className="consent__button consent__button--secondary"
              onClick={() => rejectAll()}
              data-testid="consent-banner-reject"
            >
              Reject all
            </button>
            <button
              type="button"
              className="consent__button consent__button--link"
              onClick={() => setExpanded(true)}
              data-testid="consent-banner-customise"
            >
              Choose what to allow
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * The footer's "Manage cookies" control.
 *
 * Reopening the choice has to be possible after it has been made — that is the
 * withdrawal route, and the cookie policy promises it.
 */
export function ManageCookiesButton() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        className="consent__manage-link"
        onClick={() => setOpen(true)}
        data-testid="manage-cookies"
      >
        Manage cookies
      </button>

      {open ? (
        <div className="consent-dialog" role="dialog" aria-modal="true" aria-labelledby="consent-dialog-heading" data-testid="consent-dialog">
          <div className="consent-dialog__panel">
            <h2 className="consent-dialog__heading" id="consent-dialog-heading">
              Manage cookies
            </h2>
            <ConsentPreferences
              onSaved={close}
              footer={
                <button
                  type="button"
                  className="consent__button consent__button--link"
                  onClick={close}
                  data-testid="consent-dialog-close"
                >
                  Close
                </button>
              }
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
