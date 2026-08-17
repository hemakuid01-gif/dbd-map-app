import { describe, expect, it } from "vitest";
import { assessPasswordStrength } from "./passwordStrength";

describe("assessPasswordStrength", () => {
  it("marks a short single-category password as weak", () => {
    expect(assessPasswordStrength("rahasia")).toMatchObject({ label: "Lemah", score: 0 });
  });

  it("rewards a long password with upper case, numbers, and symbols", () => {
    expect(assessPasswordStrength("Jepara!2026Aman")).toMatchObject({ label: "Sangat kuat", score: 4, percent: 100 });
  });
});
