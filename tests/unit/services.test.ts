import { beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "@/services/authService";
import { orderService } from "@/services/orderService";

// A stand-in for the Supabase client: it records writes and returns the queued answers.
const fake = vi.hoisted(() => {
  const writes: string[] = [];
  const answers: { data?: unknown; error?: unknown }[] = [];

  const query = (table: string) => {
    const chain: Record<string, unknown> = {
      then: (resolve: (value: unknown) => unknown) => resolve({ data: null, error: null, ...answers.shift() }),
    };
    for (const name of ["select", "eq", "in", "order", "single", "maybeSingle"]) chain[name] = () => chain;
    for (const name of ["insert", "update", "delete"]) {
      chain[name] = () => {
        writes.push(`${name} ${table}`);
        return chain;
      };
    }
    return chain;
  };

  return { writes, answers, query, signInWithPassword: vi.fn(), signUp: vi.fn() };
});

vi.mock("@/lib/supabase", () => ({
  supabase: { from: fake.query, auth: { signInWithPassword: fake.signInWithPassword, signUp: fake.signUp } },
}));

beforeEach(() => {
  fake.writes.length = 0;
  fake.answers.length = 0;
  fake.signInWithPassword.mockReset().mockResolvedValue({ error: null });
  fake.signUp.mockReset().mockResolvedValue({ data: { session: {} }, error: null });
});

describe("demo sign-in", () => {
  it("rejects a wrong OTP without contacting the server", async () => {
    await expect(authService.verifyOtp("1000000003", "000000")).rejects.toThrow("Invalid demo OTP");
    expect(fake.signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs an existing number in", async () => {
    await authService.verifyOtp("1000000003", "111111");

    expect(fake.signInWithPassword).toHaveBeenCalledOnce();
    expect(fake.signUp).not.toHaveBeenCalled();
  });

  it("creates the account on a first visit", async () => {
    fake.signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });

    await authService.verifyOtp("9000000001", "111111");

    expect(fake.signUp).toHaveBeenCalledOnce();
  });
});

describe("order changes", () => {
  it("does not save a skipped status", async () => {
    fake.answers.push({ data: { status: "ordered" } });

    await expect(orderService.updateStatus("o1", "delivered")).rejects.toThrow("Invalid order status transition");
    expect(fake.writes).toEqual([]);
  });

  it("does not change the items of a dispatched order", async () => {
    fake.answers.push({ data: { order_id: "o1" } }, { data: { status: "dispatched" } });

    await expect(orderService.updateItemQuantity("i1", 5)).rejects.toThrow("can no longer be modified");
    expect(fake.writes).toEqual([]);
  });

  it("saves an order before its items", async () => {
    fake.answers.push({ data: { id: "o1" } });

    await orderService.create({ userId: "u1", items: [{ productId: "p1", quantity: 2 }] });

    expect(fake.writes).toEqual(["insert orders", "insert order_items"]);
  });
});
