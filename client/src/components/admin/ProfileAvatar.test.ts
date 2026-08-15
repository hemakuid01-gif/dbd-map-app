import { describe, expect, it } from "vitest";
import { AVATAR_PRESETS, isAvatarPresetId } from "./ProfileAvatar";

describe("avatar presets", () => {
  it("provides distinct preset identifiers for selection", () => {
    expect(new Set(AVATAR_PRESETS.map((preset) => preset.id)).size).toBe(AVATAR_PRESETS.length);
  });

  it("accepts only supported preset identifiers", () => {
    expect(isAvatarPresetId("teal-shield")).toBe(true);
    expect(isAvatarPresetId("not-a-preset")).toBe(false);
  });
});
