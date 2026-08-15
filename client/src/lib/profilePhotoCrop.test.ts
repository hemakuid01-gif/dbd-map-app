import { describe, expect, it } from "vitest";
import { estimateDataUrlBytes, getCropDrawRect } from "./profilePhotoCrop";

describe("profile photo crop helpers", () => {
  it("covers a square crop area while keeping the source image centered", () => {
    expect(getCropDrawRect(400, 200, 200, 1, { x: 0, y: 0 })).toEqual({
      left: -100,
      top: 0,
      width: 400,
      height: 200,
    });
  });

  it("moves the crop image only within its permitted overflow area", () => {
    expect(getCropDrawRect(400, 200, 200, 1, { x: 4, y: -4 })).toMatchObject({
      left: 0,
      top: 0,
    });
  });

  it("estimates payload bytes after the data URL prefix and padding", () => {
    expect(estimateDataUrlBytes("data:image/jpeg;base64,QUJDRA==")).toBe(4);
  });
});
