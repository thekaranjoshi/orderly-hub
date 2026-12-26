// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "@/contexts/CartContext";
import type { Product } from "@/types";

const auth = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: auth.user }) }));

const notebook: Product = {
  id: "p1",
  name: "Ruled Notebook",
  description: "",
  imageUrl: "",
  imageUrls: [],
  isActive: true,
  createdAt: "2026-01-01T00:00:00Z",
};

const openCart = () => renderHook(() => useCart(), { wrapper: CartProvider });

// An in-memory localStorage, because Node's own global hides the jsdom one on some versions.
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
});

beforeEach(() => {
  saved.clear();
  auth.user = { id: "asha" };
});
afterEach(cleanup);

describe("cart", () => {
  it("adds to the quantity when the same product is added again", () => {
    const { result } = openCart();

    act(() => result.current.addItem(notebook));
    act(() => result.current.addItem(notebook, 2));

    expect(result.current.items).toHaveLength(1);
    expect(result.current.totalItems).toBe(3);
  });

  it("removes a line when its quantity becomes zero", () => {
    const { result } = openCart();

    act(() => result.current.addItem(notebook));
    act(() => result.current.updateQuantity(notebook.id, 0));

    expect(result.current.items).toEqual([]);
  });

  it("is still there after the page is reloaded", () => {
    const first = openCart();
    act(() => first.result.current.addItem(notebook, 4));
    first.unmount();

    expect(openCart().result.current.totalItems).toBe(4);
  });

  it("is not shown to a different user", () => {
    const first = openCart();
    act(() => first.result.current.addItem(notebook));
    first.unmount();

    auth.user = { id: "ravi" };

    expect(openCart().result.current.items).toEqual([]);
  });

  it("is forgotten on logout", () => {
    const { result, rerender } = openCart();
    act(() => result.current.addItem(notebook));

    auth.user = null;
    rerender();

    expect(result.current.items).toEqual([]);
    expect(localStorage.getItem("cart:asha")).toBeNull();
  });
});
