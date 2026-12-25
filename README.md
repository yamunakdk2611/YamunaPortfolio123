# Yamuna Khadka — Portfolio

Full-stack portfolio built with the Next.js App Router. The public site, admin area, API, and server-side MySQL access live in this app; there is no separate Express service.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Redux Toolkit + RTK Query · MySQL (`mysql2`) · Zod 4 · Nodemailer · jose (signed session cookie) · Tailwind CSS v4

Feature and admin UI styling uses Tailwind utilities in the component files. `src/app/globals.css` is the Tailwind entry point and contains shared theme tokens, browser-level defaults, and the few animations used by components. Geist, Outfit, Syne, and Yellowtail are bundled under `src/app/fonts` and loaded with `next/font/local`; no remote font service is required.

## Structure

```text
src/
├── app/                 routes only (thin): (public)/, admin/, api/, uploads/
├── features/
│   ├── hero, about, stack, resume, achievements/   section components
│   ├── projects/        components, api.ts (client), schemas.ts, types.ts, server/repository.ts
│   ├── portfolio/       content types, schemas, server/{repository,service}.ts, tools.ts
│   ├── contact/         form, schemas, server/{repository,mail}.ts
│   ├── auth/            login form, schemas, server/session.ts
│   ├── admin/           admin shell, collection editor, dashboard
│   └── site/            static identity/section copy (config.ts), theme + Customize provider
├── components/          ui/ (Reveal, Icons, ...) and layout/ (Nav, Footer, Background, ...)
├── lib/                 db (MySQL + dev JSON store), http helpers, uploads, Redux store and RTK Query API
└── middleware.ts        protects /admin and /api/admin
```

Public pages are Server Components that read the database directly. Client components are limited to interactivity: navigation highlight, theme, background canvas, scroll UI, reveal animation, project card tilt, contact form, and the admin editors.

## Setup

```bash
npm install
npm run typecheck
```

Create `.env.local` from `.env.example` if it does not exist, then set your local secrets. The checked-in example contains placeholders only.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev              # http://localhost:3000
npm run build && npm start
```

## Verification and deployment

Run `npm run typecheck`, `npm run build`, and inspect `/api/health` after configuring MySQL. Configure SMTP separately to verify real inbox delivery. Production uploads need a persistent disk or a cloud object-storage adapter; the default local `uploads/` directory is intended for a persistent host volume.

### Cloudflare Workers Builds

The repository has no Wrangler or OpenNext config; `wrangler deploy` generates both during each Cloudflare build. OpenNext takes the `WORKER_SELF_REFERENCE` service name from `name` in `package.json`, while Workers Builds deploys to the Worker connected in the dashboard. **Keep `name` in `package.json` identical to that Worker name (`yamunaportfolio123`)**, otherwise the deployment fails with error 10143. If you rename one, rename the other.

## Notes

- Profile, hero, and admin-managed portfolio collections come from MySQL. The Services cards are static in `src/features/about/components/ServicesSection.tsx`; section headings, marquee copy, and decorative skill-ring copy live in `src/features/site/config.ts`.
- Projects store four image paths: the existing `image` column remains the main card image, and startup migrations add `image_2`, `image_3`, and `image_4` for the detail gallery.
- Existing files in `uploads/` are the images and CV from the previous project.
- Customize panel (Ctrl/Cmd + Shift + E, `?edit`, or double-click the footer copyright) keeps the browser-only look and feature toggles.
