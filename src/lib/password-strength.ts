/**
 * Password strength guidance.
 *
 * Length first, and no composition rules. Demanding a digit and a symbol
 * pushes people towards `Password1!` — short, predictable, and weaker than a
 * long passphrase that the same rule would reject. So length carries the score
 * and the only penalties are for patterns that are genuinely guessable.
 *
 * This is guidance, not a gate: anything at or above {@link MIN_PASSWORD_LENGTH}
 * is accepted, and a weak score shows a hint rather than blocking submission.
 *
 * An optional estimator can be plugged in later — `zxcvbn` lazy-loaded behind
 * {@link estimateStrength}'s signature — without changing any caller. It is not
 * bundled here because CI fails the build when a lockfile changes.
 */

/** The only hard requirement. Below this, the field is invalid. */
export const MIN_PASSWORD_LENGTH = 12;

/** Longer than this earns no further score: the extra length is already plenty. */
const LENGTH_CEILING = 24;

export type PasswordScore = 0 | 1 | 2 | 3 | 4;

export interface PasswordStrength {
  score: PasswordScore;
  /** Short label for the meter. */
  label: string;
  /** What would most improve this particular password, or null when it is strong. */
  hint: string | null;
  /** False when the password is too short to be accepted at all. */
  meetsMinimum: boolean;
}

const LABELS: Record<PasswordScore, string> = {
  0: "Very weak",
  1: "Weak",
  2: "Fair",
  3: "Good",
  4: "Strong",
};

/** Passwords common enough that length alone cannot save them. */
const COMMON = new Set([
  "password",
  "passw0rd",
  "password1",
  "password123",
  "123456",
  "12345678",
  "123456789",
  "qwerty",
  "qwertyuiop",
  "letmein",
  "welcome",
  "admin",
  "iloveyou",
  "monkey",
  "dragon",
  "football",
  "abc123",
  "111111",
  "000000",
  "petad",
]);

/** True for `aaaaaa`, `ababab`, `abcabcabc` — a short unit repeated to length. */
function isRepeatedUnit(value: string): boolean {
  if (value.length < 6) return false;

  for (let unit = 1; unit <= Math.floor(value.length / 2); unit += 1) {
    if (value.length % unit !== 0) continue;
    const candidate = value.slice(0, unit);
    if (candidate.repeat(value.length / unit) === value) return true;
  }
  return false;
}

/** True for a run of four or more sequential characters: `abcd`, `4321`. */
function hasSequentialRun(value: string): boolean {
  let ascending = 1;
  let descending = 1;

  for (let index = 1; index < value.length; index += 1) {
    const step = value.charCodeAt(index) - value.charCodeAt(index - 1);
    ascending = step === 1 ? ascending + 1 : 1;
    descending = step === -1 ? descending + 1 : 1;
    if (ascending >= 4 || descending >= 4) return true;
  }
  return false;
}

/**
 * Scores a password and says what would most improve it.
 *
 * Length does the work: the score rises with length up to
 * {@link LENGTH_CEILING}, and variety only breaks ties. Penalties apply to a
 * password that is a known-common one, a repeated unit, or a long sequential
 * run — all of which a guesser tries first regardless of length.
 */
export function estimateStrength(password: string): PasswordStrength {
  if (password === "") {
    return { score: 0, label: LABELS[0], hint: null, meetsMinimum: false };
  }

  const normalised = password.toLowerCase();
  const meetsMinimum = password.length >= MIN_PASSWORD_LENGTH;

  if (COMMON.has(normalised)) {
    return {
      score: 0,
      label: LABELS[0],
      hint: "This is one of the most commonly used passwords. Choose something else.",
      meetsMinimum,
    };
  }

  if (!meetsMinimum) {
    return {
      score: password.length >= 8 ? 1 : 0,
      label: LABELS[password.length >= 8 ? 1 : 0],
      hint: `Use at least ${MIN_PASSWORD_LENGTH} characters. A few unrelated words work well.`,
      meetsMinimum: false,
    };
  }

  // Length earns the score; everything below can only take it away.
  const span = LENGTH_CEILING - MIN_PASSWORD_LENGTH;
  const overMinimum = Math.min(password.length - MIN_PASSWORD_LENGTH, span);
  let score = 2 + Math.round((overMinimum / span) * 2);

  if (isRepeatedUnit(normalised) || hasSequentialRun(normalised)) {
    score = Math.min(score, 1);
    return {
      score: score as PasswordScore,
      label: LABELS[score as PasswordScore],
      hint: "Repeated or sequential characters are easy to guess. Mix in something less predictable.",
      meetsMinimum: true,
    };
  }

  // One distinct character repeated, e.g. a long run of the same letter.
  if (new Set(normalised).size <= 3) {
    score = Math.min(score, 1);
    return {
      score: score as PasswordScore,
      label: LABELS[score as PasswordScore],
      hint: "Too few different characters. Try a few unrelated words instead.",
      meetsMinimum: true,
    };
  }

  const clamped = Math.max(0, Math.min(4, score)) as PasswordScore;

  return {
    score: clamped,
    label: LABELS[clamped],
    hint:
      clamped >= 3
        ? null
        : "Longer is stronger. A few unrelated words beat a short password with symbols in it.",
    meetsMinimum: true,
  };
}
