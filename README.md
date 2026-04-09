# Orderly Hub 

Orderly Hub is a responsive ordering dashboard for teams that need a simple way to manage products, customers, and order progress across admin, employee, and customer roles.

## Tech stack

- Vite
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase

## Local development

```sh
npm install
npm run dev
```

The app runs on port `8080` in development.

## Environment variables

Required values:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_AUTH_MODE`
- `VITE_REQUIRE_ADDRESS`

## Production build

```sh
npm run build
npm run preview
```

## Deployment

This project is configured as a Vite SPA and can be deployed to platforms like Vercel, Netlify, or Docker.

Included deployment helpers:

- `vercel.json`
- `netlify.toml`
- `Dockerfile`

Optional Docker commands:

```sh
docker build -t orderly-hub .
docker run -p 8080:80 orderly-hub
```
