# Release checklist

Work through this before tagging a production release. Every box is a gate: if
one cannot be ticked, the release waits.

Backlog item #100 owns this checklist. The legal section below was added with
the legal pages (issue #803) and is the part that blocks on people rather than
on CI.

## Legal and compliance

- [ ] **Legal copy approved.** Every document in `src/content/legal/` has been
      reviewed and signed off by a lawyer, and its `status` in
      `src/content/legal/index.ts` reads `approved` rather than `placeholder`.
      While any document is still `placeholder`, its page shows a visible draft
      notice and `hasUnapprovedLegalCopy()` returns `true` — the automated
      check in `src/content/legal/__tests__/legal-content.test.ts` records the
      current state, so this box cannot be ticked by accident.
- [ ] **"Last updated" dates reflect the approved copy**, not the date the
      placeholder was drafted.
- [ ] **Consent categories match the cookie policy.** Every category the
      consent banner offers is described on `/legal/cookies`, and nothing
      non-essential loads before opt-in.
- [ ] **Policy version bumped** if a consent category was added or changed, so
      returning users are asked again instead of carrying over a stale answer.

## Quality gates

- [ ] `npm run lint` passes.
- [ ] `npm run test:coverage` passes and meets the configured thresholds.
- [ ] `npm run test:e2e` passes on every browser in the matrix.
- [ ] `npm run build` succeeds and `node scripts/check-prod-bundle.mjs` reports
      no MSW in the bundle.
- [ ] `npm audit --audit-level=high` is clean.
- [ ] Lockfiles are unchanged, or the change is deliberate and reviewed.

## Accessibility

- [ ] Storybook's a11y addon reports no violations on changed components.
- [ ] New interactive controls are reachable and operable by keyboard.
- [ ] New copy has been checked against `docs/accessibility.md`.

## Release

- [ ] Version bumped and changelog updated.
- [ ] Staging deploy verified against the smoke path in `docs/deploy.md`.
- [ ] Rollback plan confirmed.
