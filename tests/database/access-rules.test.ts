import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actingAs, createDatabase, signIn, type Session } from "./database";

// Ids from the sample data in supabase/setup.sql.
const CUSTOMER_ID = "a0000000-0000-4000-8000-000000000003";
const OTHER_CUSTOMER_ID = "a0000000-0000-4000-8000-000000000004";
const OWN_ADDRESS = "b0000000-0000-4000-8000-000000000002";
const OTHER_ADDRESS = "b0000000-0000-4000-8000-000000000003";
const OPEN_ORDER = "d0000000-0000-4000-8000-000000000001";
const DISPATCHED_ORDER = "d0000000-0000-4000-8000-000000000002";
const OTHER_ORDER = "d0000000-0000-4000-8000-000000000004";

let db: PGlite;
let admin: Session;
let employee: Session;
let customer: Session;

beforeAll(async () => {
  db = await createDatabase();
  admin = await signIn(db, "1000000001");
  employee = await signIn(db, "1000000002");
  customer = await signIn(db, "1000000003");
});

afterAll(async () => {
  await db.close();
});

const count = async (tx: Transaction, table: string, where = "true") => {
  const { rows } = await tx.query<{ n: number }>(`select count(*)::int as n from public.${table} where ${where}`);
  return rows[0].n;
};

const changed = async (tx: Transaction, sql: string) => (await tx.query(sql)).affectedRows;

describe("a visitor who is not signed in", () => {
  it("sees no profiles", async () => {
    expect(await actingAs(db, null, (tx) => count(tx, "profiles"))).toBe(0);
  });

  it("cannot read orders at all", async () => {
    await expect(actingAs(db, null, (tx) => count(tx, "orders"))).rejects.toThrow(/permission denied/);
  });
});

describe("a customer", () => {
  it("sees only their own profile, orders and addresses", async () => {
    await actingAs(db, customer, async (tx) => {
      expect(await count(tx, "profiles")).toBe(1);
      expect(await count(tx, "orders")).toBeGreaterThan(0);
      expect(await count(tx, "orders", `user_id <> '${CUSTOMER_ID}'`)).toBe(0);
      expect(await count(tx, "addresses", `user_id <> '${CUSTOMER_ID}'`)).toBe(0);
    });
  });

  it("cannot read another customer's order, even by its id", async () => {
    await actingAs(db, customer, async (tx) => {
      expect(await count(tx, "orders", `id = '${OTHER_ORDER}'`)).toBe(0);
      expect(await count(tx, "order_items", `order_id = '${OTHER_ORDER}'`)).toBe(0);
    });
  });

  it("can place an order for themselves", async () => {
    const sql = `insert into public.orders (user_id, address_id) values ('${CUSTOMER_ID}', '${OWN_ADDRESS}')`;
    expect(await actingAs(db, customer, (tx) => changed(tx, sql))).toBe(1);
  });

  it.each([
    ["for someone else", `insert into public.orders (user_id) values ('${OTHER_CUSTOMER_ID}')`],
    ["to someone else's address", `insert into public.orders (user_id, address_id) values ('${CUSTOMER_ID}', '${OTHER_ADDRESS}')`],
    ["that is already delivered", `insert into public.orders (user_id, status) values ('${CUSTOMER_ID}', 'delivered')`],
    ["with a forged staff comment", `insert into public.orders (user_id, comment) values ('${CUSTOMER_ID}', 'Paid')`],
  ])("cannot place an order %s", async (_, sql) => {
    await expect(actingAs(db, customer, (tx) => changed(tx, sql))).rejects.toThrow(/row-level security/);
  });

  it("can edit the instructions before dispatch", async () => {
    const sql = `update public.orders set instructions = 'Ring the bell' where id = '${OPEN_ORDER}'`;
    expect(await actingAs(db, customer, (tx) => changed(tx, sql))).toBe(1);
  });

  it("cannot edit, cancel or add to an order once it is dispatched", async () => {
    await actingAs(db, customer, async (tx) => {
      expect(await changed(tx, `update public.orders set instructions = 'x' where id = '${DISPATCHED_ORDER}'`)).toBe(0);
      expect(await changed(tx, `delete from public.orders where id = '${DISPATCHED_ORDER}'`)).toBe(0);
      expect(await changed(tx, `update public.order_items set quantity = 99 where order_id = '${DISPATCHED_ORDER}'`)).toBe(0);
    });
  });

  it.each([
    ["change the status of their own order", `update public.orders set status = 'packed' where id = '${OPEN_ORDER}'`],
    ["write the staff comment", `update public.orders set comment = 'Paid' where id = '${OPEN_ORDER}'`],
  ])("cannot %s", async (_, sql) => {
    await expect(actingAs(db, customer, (tx) => changed(tx, sql))).rejects.toThrow(/only staff/i);
  });

  it("cannot move their order to someone else's address", async () => {
    const sql = `update public.orders set address_id = '${OTHER_ADDRESS}' where id = '${OPEN_ORDER}'`;
    await expect(actingAs(db, customer, (tx) => changed(tx, sql))).rejects.toThrow(/row-level security/);
  });

  it.each([
    ["make themselves an admin", "update public.profiles set role = 'admin'"],
    ["take another phone number", "update public.profiles set phone = '9999999999'"],
    ["add a product", "insert into public.products (name) values ('Free item')"],
  ])("cannot %s", async (_, sql) => {
    await expect(actingAs(db, customer, (tx) => changed(tx, sql))).rejects.toThrow(/row-level security/);
  });

  it("cannot post a chat message as the shop", async () => {
    const sql = `insert into public.order_messages (order_id, sender_user_id, sender_role, message)
                 values ('${OPEN_ORDER}', '${CUSTOMER_ID}', 'admin', 'Refund approved')`;
    await expect(actingAs(db, customer, (tx) => changed(tx, sql))).rejects.toThrow(/row-level security/);
  });
});

describe("an employee", () => {
  it("sees every customer's orders and can move them forward", async () => {
    await actingAs(db, employee, async (tx) => {
      expect(await count(tx, "orders", `id = '${OTHER_ORDER}'`)).toBe(1);
      expect(await changed(tx, `update public.orders set status = 'dispatched' where id = '${OTHER_ORDER}'`)).toBe(1);
    });
  });

  it("cannot change the catalogue", async () => {
    expect(await actingAs(db, employee, (tx) => changed(tx, "update public.products set name = 'x'"))).toBe(0);
  });
});

describe("an admin", () => {
  it("can add products and customers, and order on a customer's behalf", async () => {
    await actingAs(db, admin, async (tx) => {
      expect(await changed(tx, "insert into public.products (name) values ('Glue Stick')")).toBe(1);
      expect(await changed(tx, "insert into public.profiles (name, phone, role) values ('New Sample', '9000000001', 'customer')")).toBe(1);
      expect(await changed(tx, `insert into public.orders (user_id) values ('${OTHER_CUSTOMER_ID}')`)).toBe(1);
    });
  });

  it("unlinks a sign-in when the customer's phone number is changed", async () => {
    await actingAs(db, admin, async (tx) => {
      await tx.query(`update public.profiles set phone = '9000000002' where id = '${CUSTOMER_ID}'`);
      expect(await count(tx, "profiles", `id = '${CUSTOMER_ID}' and auth_user_id is null`)).toBe(1);
    });
  });
});

describe("the nightly reset", () => {
  it("restores the sample data", async () => {
    await db.transaction(async (tx) => {
      const before = await count(tx, "orders");
      await tx.exec("delete from public.orders");
      await tx.query("select public.reset_demo_data()");
      expect(await count(tx, "orders")).toBe(before);
      await tx.rollback();
    });
  });
});
