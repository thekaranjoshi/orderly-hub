import { describe, expect, it } from "vitest";
import { canTransitionOrderStatus, ORDER_STATUS_SEQUENCE } from "@/lib/orderStatus";
import { MAX_PRODUCT_IMAGE_SIZE_BYTES, validateProductImage } from "@/lib/imageUtils";

describe("order status", () => {
  it("moves forward one step at a time", () => {
    ORDER_STATUS_SEQUENCE.slice(0, -1).forEach((status, i) => {
      expect(canTransitionOrderStatus(status, ORDER_STATUS_SEQUENCE[i + 1])).toBe(true);
    });
  });

  it("cannot skip a step or go back", () => {
    expect(canTransitionOrderStatus("ordered", "dispatched")).toBe(false);
    expect(canTransitionOrderStatus("delivered", "in_transit")).toBe(false);
  });
});

describe("product photo checks", () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], "photo", { type });

  it("accepts an image up to 1 MB", () => {
    expect(() => validateProductImage(file("image/png", MAX_PRODUCT_IMAGE_SIZE_BYTES))).not.toThrow();
  });

  it("rejects a larger image", () => {
    expect(() => validateProductImage(file("image/png", MAX_PRODUCT_IMAGE_SIZE_BYTES + 1))).toThrow(/1 MB/);
  });

  it("rejects a file that is not an image", () => {
    expect(() => validateProductImage(file("application/pdf", 10))).toThrow(/valid image/);
  });
});
