import { describe, it, expect } from "vitest";
import { MIN_PASSWORD_LENGTH, estimateStrength } from "../password-strength";

describe("estimateStrength", () => {
  it("says nothing about an empty password", () => {
    const result = estimateStrength("");
    expect(result.score).toBe(0);
    expect(result.hint).toBeNull();
    expect(result.meetsMinimum).toBe(false);
  });

  it("rejects anything below the minimum length", () => {
    const result = estimateStrength("short");
    expect(result.meetsMinimum).toBe(false);
    expect(result.hint).toContain(String(MIN_PASSWORD_LENGTH));
  });

  it("treats the minimum length as the boundary it claims to be", () => {
    expect(estimateStrength("a".repeat(MIN_PASSWORD_LENGTH - 1)).meetsMinimum).toBe(false);
    expect(estimateStrength("correct horse battery".slice(0, MIN_PASSWORD_LENGTH)).meetsMinimum).toBe(
      true,
    );
  });

  it("rewards length rather than composition", () => {
    // The long passphrase has no digits or symbols; the short one has both.
    const passphrase = estimateStrength("correct horse battery staple");
    const gauntlet = estimateStrength("P@ssw0rd!2x");

    expect(passphrase.score).toBeGreaterThan(gauntlet.score);
    expect(passphrase.hint).toBeNull();
  });

  it("scores a long passphrase as strong", () => {
    const result = estimateStrength("mellow trumpet harbour lantern");
    expect(result.score).toBe(4);
    expect(result.label).toBe("Strong");
    expect(result.hint).toBeNull();
  });

  it("rises with length", () => {
    const scores = [12, 16, 20, 24].map((length) =>
      estimateStrength(`mellowtrumpetharbourlantern`.slice(0, length)).score,
    );
    // Monotonic: each step is at least as strong as the one before.
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]!).toBeGreaterThanOrEqual(scores[i - 1]!);
    }
  });

  it.each(["password", "PASSWORD", "qwerty", "letmein", "password123", "iloveyou"])(
    "marks %s as a known-common password whatever its length",
    (password) => {
      const result = estimateStrength(password);
      expect(result.score).toBe(0);
      expect(result.hint).toMatch(/commonly used/i);
    },
  );

  it("penalises a repeated unit even when it is long", () => {
    const result = estimateStrength("abcabcabcabcabcabc");
    expect(result.score).toBeLessThanOrEqual(1);
    expect(result.hint).toMatch(/repeated or sequential/i);
  });

  it("penalises a long sequential run", () => {
    const result = estimateStrength("abcdefghijklmnop");
    expect(result.score).toBeLessThanOrEqual(1);
    expect(result.hint).toMatch(/repeated or sequential/i);
  });

  it("penalises too few distinct characters", () => {
    const result = estimateStrength("aaaaaaaaaaaaaaaa");
    expect(result.score).toBeLessThanOrEqual(1);
    expect(result.hint).not.toBeNull();
  });

  it("never demands a digit, a symbol or a capital", () => {
    const result = estimateStrength("mellow trumpet harbour lantern");
    expect(result.hint).toBeNull();
    // A password of only lowercase letters and spaces is allowed to be strong.
    expect(result.meetsMinimum).toBe(true);
  });

  it("keeps the score inside its declared range", () => {
    for (const password of ["", "a", "short", "a".repeat(200), "correct horse battery staple"]) {
      const { score } = estimateStrength(password);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(4);
    }
  });
});
