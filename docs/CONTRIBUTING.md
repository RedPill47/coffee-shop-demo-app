# Contributing Guide

Thank you for contributing to Café Aroma. This document explains how we work, our coding conventions, and the pull request process so changes ship safely and predictably.

## Table of Contents
- Principles
- Project Setup
- Branching, Commits, and PRs
- Code Style and Conventions
- Frontend Conventions
- Supabase and Migrations
- Security and RLS
- Testing and QA
- Adding Features (checklists)
- Common Pitfalls

---

## Principles
- Safety first: preserve data integrity; never bypass RLS.
- Small, focused changes: one feature or fix per PR.
- Consistency over novelty: match existing patterns unless there is strong reason.
- Document decisions in code and include migration rationale where relevant.

## Project Setup
- Node 18+ recommended
- Install: `npm i`
- Dev server: `npm run dev`
- Lint: `npm run lint`
- Migrate DB: `npm run migrate` (see Migrations section)
- Supabase env: `.env` must include `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Branching, Commits, and PRs
- Branch naming: `feature/<short-name>`, `fix/<issue>`, `chore/<desc>`
- Use Conventional Commits:
  - feat: add checkout loyalty trigger
  - fix: prevent staff editing archived orders
  - chore: refactor PageHeader breadcrumbs
  - docs: add architecture guide
- Keep commits atomic; rebase/squash before merging if noisy.
- PRs:
  - Target default branch (main unless specified).
  - Title in imperative form; short and clear.
  - Description includes: problem, solution, screenshots (if UI), migration notes.
  - Link issues.
  - Check the PR checklist below.

### PR Checklist
- [ ] Code compiles (`npm run dev`) and lints (`npm run lint`).
- [ ] No TypeScript errors in touched files.
- [ ] UI matches existing style (PageHeader + Footer for public pages).
- [ ] Role access verified (AdminRoute/RoleEnforcer paths).
- [ ] RLS considered; no service keys in client.
- [ ] Migrations (if any) are idempotent and documented.
- [ ] Manual QA steps included.

## Code Style and Conventions
- Language: TypeScript.
- Components: Functional React components, hooks, no class components.
- Naming: `PascalCase` for components, `camelCase` for variables/functions.
- Files: co-locate page-specific components next to pages when useful; shared components in `src/components`.
- Imports: absolute aliases from `@/` where configured.
- Avoid one-letter variable names except for simple iterators.
- Comments: minimal; prefer clear code and extraction.
- Lint: run `npm run lint` and fix warnings where possible.

## Frontend Conventions
- UI: shadcn/ui primitives, Tailwind for styling.
- Layout: public pages use `container mx-auto px-4 max-w-6xl`, `PageHeader`, and global `Footer`.
- Forms: react-hook-form + zod for validation; initialize defaultValues to avoid uncontrolled→controlled warnings.
- State: local state with React hooks; server state with TanStack Query.
- Accessibility: ensure interactive elements have labels; maintain focus states.
- Routing: add new routes to `src/App.tsx`; use `AdminRoute` for admin/staff.
- Role behavior: if staff/admin should not see customer UI, ensure `RoleEnforcer` allows only intended paths.
- Images: item thumbnails stored in Supabase Storage bucket `item-images` at `items/<slug>.<ext>`; use admin upload in Items page.

## Supabase and Migrations
- Never embed service keys in the frontend.
- RLS must remain enabled on all user data tables.
- Migrations in `supabase/migrations` are the source of truth for schema/policy.
- Write **idempotent** SQL where practical:
  - Use `DROP POLICY IF EXISTS` then `CREATE POLICY`.
  - `CREATE TABLE IF NOT EXISTS` for additive tables.
  - Guard constraint creation with `DO $$ BEGIN IF NOT EXISTS (...) THEN ... END IF; END $$;` when needed.
- Test migrations in a dev project before running on staging/prod.
- Apply with:
  - `npm run migrate` (requires Supabase CLI; set `SUPABASE_ACCESS_TOKEN` in shell)
  - If the base schema exists (created previously), set `SKIP_BASE_MIGRATION=true`.

## Security and RLS
- Policies to preserve:
  - Catalog (categories/items/settings): public read, admin manage only.
  - Profiles: users read/update own; admins can update any.
  - Orders: customers can insert their own while role=customer; staff/admin read all; staff update only active; admin update/delete any.
  - Loyalty: users see their history; admins can see all.
  - Roles: only admins can manage; trigger blocks admin self-demotion.
- Triggers/functions:
  - `handle_new_user()` assigns role based on `settings.admin_signup_code` / `settings.staff_signup_code`.
  - `handle_orders_loyalty()` awards/revokes points on payment/cancel transitions.

## Testing and QA
- Unit tests are not yet configured. For now, rely on manual QA:
  - Customer flows: sign up, browse menu, add to cart, checkout (card redirects to /pay/:id), loyalty accrual when paid, cancel pending order.
  - Staff flows: staff-auth signup, Orders page create walk-in, edit items, mark as… transitions, Collect Card navigation.
  - Admin flows: Items uploads, Beans tab management, Customers loyalty adjust, Team role change with confirmation, delete order.
  - RLS sanity: unauth or wrong-role requests should be blocked.
- Scripts:
  - `npm run test:supabase` to check basic DB connectivity/seed and RLS behavior.

## Adding Features (checklists)

### New public page
- [ ] Create `src/pages/<Name>.tsx` with `PageHeader` + standard container.
- [ ] Add route in `src/App.tsx`.
- [ ] Link from navbar if public (customers) only.
- [ ] Include `Footer` automatically (do not add a local footer section).

### New admin page or tab
- [ ] Add file under `src/pages/admin/`.
- [ ] Register nested route under `/admin` in `src/App.tsx`.
- [ ] Add link in `AdminLayout` if admin-only.
- [ ] Gate with `AdminRoute` and add specific permission checks in UI.

### DB change
- [ ] Create a new migration file in `supabase/migrations`.
- [ ] Include policy changes and triggers with `DROP ... IF EXISTS` before `CREATE`.
- [ ] Update `src/integrations/supabase/types.ts` if schema exposed in frontend.
- [ ] Document the change in PR description and, if needed, in `docs/ARCHITECTURE.md`.

### Images & uploads
- [ ] Upload to `item-images` bucket and set `items.image_url`.
- [ ] Keep naming by slug for consistency.

## Common Pitfalls
- Uncontrolled→controlled inputs: initialize `defaultValues` in react-hook-form (e.g., `pickupTime: ''`).
- Role redirects: when adding new routes needed by staff/admin (e.g., `/pay/:id`), update `RoleEnforcer` allow-list.
- Duplicate imports: ensure there’s only one `supabase` import per file.
- Policy order: replacing policies without dropping previous ones can lead to duplicates; always `DROP POLICY IF EXISTS` first.

## License and CLA
- By contributing, you confirm you have the right to submit changes and that they will be licensed under the project’s license (if applicable). If a CLA is introduced later, contributors may be asked to sign it.

---

Questions? Open an issue or start a discussion with the maintainers.
