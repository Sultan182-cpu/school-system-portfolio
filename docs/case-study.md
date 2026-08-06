# School System — Public Portfolio Demo

## Problem

School operations are often spread across disconnected files and tools. The project explores how a single Arabic-first system can organize academic, attendance, safety, asset, maintenance, and reporting workflows without mixing data between schools.

## Solution and my role

I designed and implemented the application end to end: the Next.js interface, Supabase authentication, PostgreSQL schema, RBAC permission model, row-level security policies, workflow rules, automated tests, and the secured public demo experience.

## Architecture and database design

The application uses Next.js App Router and TypeScript, with Supabase Auth and PostgreSQL. School membership is part of every protected authorization decision. The active school is validated on the server, while RLS provides a second enforcement layer in the database.

## Multi-school isolation, RBAC, and RLS

- Membership and the active school scope every protected query.
- RBAC controls which modules and actions a role may use.
- RLS prevents cross-school reads and unauthorized writes.
- Automated pgTAP tests prove that the demo school cannot see a second synthetic school.

## Anonymous read-only demo

The public demo creates an anonymous, temporary session after a Turnstile check. A zero-argument server operation assigns the visitor to one allowlisted synthetic school and the fixed `portfolio_viewer` role. The browser cannot select a school, role, permission, or membership state.

The demo role can explore general synthetic records but cannot create, update, delete, approve, invite, assign roles, view access logs, or use restricted exports. Restrictive database policies independently deny anonymous writes.

## Workflows

The case study covers students and staff, student and staff attendance, follow-ups, safety inspections, assets, maintenance requests, and operational reports. All records visible in the public demo are invented for presentation.

## Testing and security review

- `137/137` Vitest tests.
- `507/507` pgTAP/RLS tests.
- Browser E2E coverage for the public pages, anonymous entry, read-only controls, guided tour, logout, unauthorized routes, and responsive widths.
- TypeScript, ESLint, production build, database lint, dependency audit, and client-bundle secret scan.
- Turnstile, rate limiting, idempotent membership creation, and a documented cleanup command for anonymous users older than seven days.

## Challenges and results

The main challenge was offering a useful one-click demo without publishing credentials or weakening the application’s existing authorization model. The result is a recruiter-friendly public landing page and guided, read-only product tour backed by database-enforced isolation.

## Technologies

Next.js 16, React 19, TypeScript, Supabase Auth, PostgreSQL, Row Level Security, Vitest, Playwright, pgTAP, Tailwind CSS, Vercel, and Cloudflare Turnstile.

## Links

- [Live Demo](https://school-system-app-sultan182-cpus-projects.vercel.app)
- [Public Repository](https://github.com/Sultan182-cpu/school-system-portfolio)
