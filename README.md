# Orderly Hub

A responsive ordering app for a small business and its regular customers. It replaces phone calls and paper registers with one place for the catalogue, orders and follow-up.

**Live demo:** https://orderly-hub-rho.vercel.app/

| Demo role | Phone | OTP |
|---|---|---|
| Admin | 1000000001 | 111111 |
| Employee | 1000000002 | 111111 |
| Customer | 1000000003 | 111111 |

The demo holds sample data only and resets every night.

## Screenshots

| Product catalogue | Order tracking and chat |
| --- | --- |
| ![Product catalogue](docs/screenshots/products.png) | ![Order tracking](docs/screenshots/order-tracking.png) |

| Admin dashboard | Admin order view |
| --- | --- |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin order view](docs/screenshots/admin-order.png) |

On a phone:

<img src="docs/screenshots/mobile.png" alt="My Orders on a phone" width="240">

## Features

- **Customer:** product catalogue with photo galleries, cart, checkout with saved addresses and order notes, order history, changes or cancellation before dispatch, chat on each order
- **Employee:** all orders, open and completed views, status updates and internal comments
- **Admin:** dashboard, products with up to five photos, customers, orders placed on a customer's behalf, replies to order chat
- Order tracking: Ordered → Packed → Dispatched → In Transit → Delivered

## Tech

React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Supabase (Postgres, Auth, Storage), Vercel.

## Sign-in and security

Access rules live in the database ([supabase/setup.sql](supabase/setup.sql)) as row level security, so they hold even if someone calls the API directly: customers reach only their own orders and addresses, only the admin manages products and customers, and the public key alone reads nothing.

The demo shows the OTP screen with a fixed code, so it needs no paid SMS service. Each phone number is backed by a Supabase user. Setting `VITE_AUTH_MODE=real` switches to Supabase SMS OTP, which needs an SMS provider.

The project started from a Lovable template and was built with AI assistance; I reviewed and tested it.

## Run it yourself

1. Create a free Supabase project.
2. In **Authentication → Sign In / Providers → Email**, turn **Confirm email** off.
3. Run [supabase/setup.sql](supabase/setup.sql) in the **SQL Editor**. It recreates the app's tables, so do not run it on a database you want to keep.
4. Copy `.env.example` to `.env.local` and add your project URL and anon key.
5. Start the app:

```sh
npm install
npm run dev
```

It runs at http://localhost:8080.

## Tests

```sh
npm test
npm run typecheck
```

- **Database rules:** runs [supabase/setup.sql](supabase/setup.sql) in an in-memory Postgres ([PGlite](https://pglite.dev/)) and checks what a visitor, customer, employee and admin can read and change. Supabase itself is replaced by small stand-ins, so no project or network is needed.
- **App logic:** cart, order status steps, product photo checks, demo sign-in and order updates.

GitHub Actions runs the type check, the tests and a build on every push.

## Hosting on Vercel

Add the two `VITE_SUPABASE_*` variables and a long random `CRON_SECRET`. A daily cron job ([api/keep-supabase-active.ts](api/keep-supabase-active.ts)) makes a small database request, which helps keep a free Supabase project from pausing.

## Author

[Karan Joshi](https://thekaranjoshi.github.io/)
