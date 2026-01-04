# Café Aroma Web App — Architecture and Implementation Guide

This document describes the system architecture, technology choices, data model, security policies, and feature implementation details for the Café Aroma application. It is intended for engineers continuing development and operations of the project.

## 1. Overview

The application is a modern, full‑stack, client‑heavy web app for a café with:

- Customer‑facing storefront (menu, cart, checkout, loyalty, retail shop)
- Role‑based admin/staff back office (orders, items, customers, team, beans)
- Persistent authentication and fine‑grained Row Level Security (RLS)
- Real‑time UI updates for orders and loyalty
- Vendor‑agnostic card payment placeholder (Stripe/Klarna can be integrated)


## 2. Tech Stack

- Frontend: Vite + React + TypeScript
- UI: shadcn/ui + Radix primitives + Tailwind CSS
- State / Data: TanStack Query (server state), React state hooks for local state
- Auth/DB: Supabase (Postgres + RLS + JWT auth)
- Theming: next‑themes, pinned to light theme (consistency)
- Build: Vite

Directory of interest: `perk-point-pro/`


## 3. Frontend Application Structure

- `src/App.tsx` — App composition: providers (Theme, Tooltip, QueryClient, Auth, Cart), router, navbar, role enforcer, global footer.
- `src/pages/*` — Feature pages (Home, Menu, Cart, Checkout, Loyalty, Account, Auth, Retail (Shop), Payment).
- `src/pages/admin/*` — Admin area (AdminLayout, Dashboard, Orders, Items, Customers, Team).
- `src/components/*` — Reusable UI scaffolding and components.
  - `PageHeader` — Standard page title + optional breadcrumbs.
  - `Footer` — Public footer displayed on non‑admin pages.
  - `AdminRoute` — Route guard for admin/staff.
  - `RoleEnforcer` — Client‑side redirect rules by role.
  - shadcn/ui components in `src/components/ui/*`.
- `src/hooks/*` — Auth (Supabase), Cart (client), Roles, Toaster.
- `src/integrations/supabase/*` — Supabase client and generated types.
- `src/lib/*` — Utilities and customizations.
  - `customizations.ts` — Fallback drink customization logic (size/milk/beans/etc.).
  - `utils/format.ts` — Money/date/time formatters.

The theming is enforced to light by wrapping with `ThemeProvider` (next‑themes) in `App.tsx`.


## 4. Routing and Role‑Based UX

- Public routes: `/`, `/menu`, `/shop`, `/cart`, `/checkout`, `/auth`, `/loyalty`, `/account`, `/pay/:id`.
- Admin area under `/admin/*` with nested routes: `orders`, `items`, `customers`, `team`.

Navbar Links:
- Customers: Home, Menu, Shop, Loyalty + Account + Cart icon.
- Staff (non‑admin): single “Staff” link to `/admin` (no cart/store links).
- Admin: single “Admin” link to `/admin`.

Route Guards:
- `AdminRoute` renders children only if user has role `admin` or `staff`.
- `RoleEnforcer` keeps staff/admin within `/admin` (and `/account` and `/pay/:id`) and redirects all other attempts to `/admin/orders`.

Staff vs Admin Restrictions (UI):
- Staff sees Orders tab; Items/Customers/Team are admin‑only.
- Staff can modify orders only while status is active (pending/confirmed/preparing/ready). Admin can modify any order anytime and can delete orders.


## 5. Authentication and Roles

Supabase Auth is used for session and user identity. Roles are stored in `public.user_roles` with single‑role semantics and a priority policy:

- Single role enforced: `admin` > `staff` > `customer`.
- A migration ensures one role per user and replaces composite unique with `unique(user_id)`.

Signup flows:
- Customers: `/auth` standard signup (role defaults to `customer`).
- Staff/Admin: `/staff-auth` supports selecting “Staff” or “Admin” signup using `staff_code` or `admin_code` in metadata.

Auth trigger `handle_new_user()`:
- Reads settings’ signup codes; assigns role accordingly (admin takes precedence, then staff, else customer).
- Always creates a `profiles` row.

Helper hooks:
- `useAuth` — wraps Supabase auth; on sign‑in redirects by role (admin → `/admin`, staff → `/admin/orders`, customers → `/`).
- `useRoles` — fetches `user_roles` for the current user; provides `isAdmin`/`isStaff` booleans.


## 6. Database Schema (Core)

Core tables (simplified):
- `categories(id, name, slug, position, active, image_url)`
- `items(id, category_id, name, slug, description, price_cents, image_url, allergens, vegetarian, vegan, active, modifiers jsonb, created_at, updated_at, stock_quantity)`
- `profiles(id, email, full_name, phone, loyalty_points, created_at, updated_at)`
- `orders(id, customer_id, status, items jsonb, subtotal_cents, tax_cents, total_cents, payment_method, payment_status, pickup_time, notes, points_earned, created_at, updated_at)`
- `loyalty_ledger(id, customer_id, order_id, points_delta, reason, created_at)`
- `user_roles(id, user_id, role, created_at)`
- `settings(id, opening_hours jsonb, tax_rate, points_per_euro, cash_enabled, card_enabled, staff_signup_code, admin_signup_code, created_at, updated_at)`

Retail/Beans:
- `beans(id, name, price_delta_cents, active, created_at, updated_at)`
- `bean_categories(bean_id, category_id)` (enables mapping specific beans to drink categories)

Key triggers & functions:
- `handle_new_user()` — see Auth above.
- `update_updated_at()` — updates `updated_at` on changes.
- `has_role(uuid, app_role)` — RLS helper.
- `handle_orders_loyalty()` — awards loyalty when an order becomes `paid`, removes on reversal/cancellation, maintains `orders.points_earned` and `profiles.loyalty_points`.

Indexes:
- On frequently filtered fields: `items(category_id, active)`, `orders(customer_id, status, created_at desc)`, etc.


## 7. Row Level Security (RLS) Policies

Public read with admin write for catalog:
- `categories`, `items`, `settings`: SELECT for everyone; ALL for admins.

Profiles:
- Users may SELECT/UPDATE their own profile.
- Admins may SELECT any profile and UPDATE (for loyalty management).

Orders:
- Customers: may INSERT their own orders only when role is `customer` (tightened policy). They may UPDATE status to `cancelled` only if current status is `pending`.
- Staff/Admin: SELECT all orders.
- Staff: UPDATE only active orders (not completed/cancelled).
- Admin: UPDATE any order; may DELETE orders.

User roles:
- Users can read their role.
- Admins manage all roles (plus a trigger prevents admin self‑demotion).

Loyalty:
- Users read their own ledger; admins may read all.


## 8. Orders Domain

Order Items JSON structure (`orders.items`):
- Array of lines: `{ product_id, name, quantity, price_cents, base_price_cents, modifiers?: [{name,value,price_cents}] }`

Workflow:
- Customer creates order at checkout; card orders redirect to `/pay/:id` (generic card form).
- Staff can create walk‑in orders via order builder.
- Staff/Admin can edit orders in admin.
- Status changes done via unified “Mark as…” dropdown.
- Staff is restricted from editing archived orders (status completed/cancelled); admin can override/delete.
- Payment: marking `payment_status = 'paid'` triggers loyalty award on the database side.

Order Views:
- Admin list shows created time, status, totals, payment status, customer name (only), actions.
- Detailed “View” dialog shows customer name/email, vertical item list with modifiers/line totals, notes, and totals. “Print” opens a print‑friendly window.


## 9. Payments

- `/pay/:id` is a provider‑agnostic card payment placeholder with Luhn validation and simple form fields.
- Staff/Admin submitting marks the order `paid`. For customers, an RLS policy allows marking their own card orders `paid`; in production, replace with a provider checkout + webhook.
- Checkout sets `payment_status` to `unpaid` and redirects card payments to `/pay/:id`.

Future Integration:
- Replace the card form with Stripe/Klarna SDK components; use webhooks to mark orders as paid.


## 10. Loyalty

- Awards only when order payment is confirmed (`payment_status` transitions to `paid`).
- The trigger logs `loyalty_ledger` entries and updates `profiles.loyalty_points`.
- Reversals/cancellations create negative ledger entries and reverse points.
- UI:
  - Loyalty page shows points overview and history with real‑time updates.
  - Account page shows recent orders and live updates.


## 11. Menu, Customization, and Beans

Customization sources:
- If `items.modifiers` exists (from DB), that is used as the source of truth for options.
- Otherwise, fallback logic is applied based on item name/category (see `src/lib/customizations.ts`).

Fallback rules (high‑level):
- Espresso: Shots + Beans (no milk/toppings).
- Americano: Size + Temp + Shots + Beans.
- Latte/Cappuccino/Flat White: Size + Milk + Flavors + Temp + Shots + Beans.
- Mocha/Hot Chocolate: Size + Milk + Flavors + Whipped topping + Temp + Beans.
- Other coffees: Size + Temp + Beans.
- Tea: Temp only.

Dynamic Beans:
- If `beans` table is populated, the “Beans” option is injected from DB (filtered by `bean_categories` mapping per category; fallback to all active beans).
- Admin configures beans and category mapping in Admin → Items → Beans tab.


## 12. Images

- Admin can upload item images from Admin → Items via Supabase Storage bucket `item-images`.
- Files are upserted at `items/<slug>.<ext>` and public URLs saved in `items.image_url`.
- Recommendation: Keep bucket public for simplicity; if private, generate signed URLs per client request.


## 13. Retail Shop (Take‑home Beans & Equipment)

- `/shop` page offers coffee beans (bag size + grind options) and brewing equipment.
- Uses the normal cart/checkout flow.
- Page includes a standard PageHeader and the global Footer.
- The sample data uses stock photos; migrate to DB‑backed catalog as needed.


## 14. Admin Area Details

- Orders: View/Edit/Mark as…/Mark Paid/Collect Card/Delete (admin only for delete, and archive edit restrictions for staff).
- Items: Tabbed by category + Beans tab in the same page; Add Category; Add Item; per‑item upload image.
- Customers: Customers view only (role=customer). Loyalty controls: +10/−10/Reset/Set. No role changes here.
- Team: Staff/Admin members only; admin can change roles (confirm dialog), cannot modify own role; admin rows hide role buttons.
- Dashboard: Today’s orders, open orders, revenue, total customers counts.


## 15. Real‑time UX

- Account page subscribes to order changes for the user to reflect live status/payment changes.
- Loyalty page subscribes to ledger and profile updates to refresh points and history.


## 16. Error Handling and UX Notes

- Controlled form inputs: Ensure default values set in react‑hook‑form to avoid uncontrolled→controlled warnings (e.g., `pickupTime` default empty string).
- Role redirects: `RoleEnforcer` whitelists `/pay/:id` to avoid unexpected 404s for staff/admin.
- Breadcrumbs: `PageHeader` uses unique keys on fragments to avoid React key warnings.


## 17. Environment and Configuration

`.env` (Vite):

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Supabase anon public key
- Optional: `STAFF_SIGNUP_CODE`, `ADMIN_SIGNUP_CODE` (set via SQL in `settings`) for `/staff-auth` flow.

Local dev:

- Install dependencies: `npm i`
- Run dev server: `npm run dev`
- Build: `npm run build`


## 18. Migrations and CLI

Migrations live in `supabase/migrations/` with chronological filenames. Key ones include:

- Base schema: tables, enums, triggers, RLS, seed data.
- `20251011190000_admin_and_stock.sql` — staff/admin order INSERT policy; `items.stock_quantity`.
- `20251011193500_staff_signup_code.sql` — adds `settings.staff_signup_code` and role assignment by code.
- `20251012143000_single_role_and_admin_profile_update.sql` — single role constraint; admin profile update policy.
- `20251012151500_admin_signup_code.sql` — adds `settings.admin_signup_code` and role assignment precedence.
- `20251012160500_orders_customer_insert_policy.sql` — tighten customer order INSERT (must have `customer` role).
- `20251012173000_customer_cancel_policy.sql` — customers can cancel own pending orders.
- `20251012174500_orders_update_policies_split.sql` — separate admin/staff UPDATE policies (staff blocked on archived orders).
- `20251012180500_orders_loyalty_triggers.sql` — award/revoke points on payment/cancel transitions.
- `20251012181500_customer_card_mark_paid_policy.sql` — allow customers to mark their card orders as paid (placeholder flow).
- `20251012190000_beans_tables.sql` — beans and bean_categories with RLS + seed.

Migration Runner:

- `scripts/migrate.mjs` supports Supabase CLI login/link/push; reads `VITE_SUPABASE_URL` for project ref.
- Supports `SKIP_BASE_MIGRATION=true` to skip the initial migration if base schema already exists (marks it applied, then pushes rest).
- Optionally sets `settings.staff_signup_code` via `STAFF_SIGNUP_CODE` from `.env`.

Testing Connectivity:

- `scripts/test-supabase.mjs` — validates categories/items/settings exist and checks RLS block for unauth `orders` insert.


## 19. Security Considerations

- RLS must remain enabled on all user data tables; do not use service keys in the browser.
- Trigger prevents admin self‑demotion.
- Staff limited to active orders; separate policy for admin updates.
- Customer can update own order status to `cancelled` only while `pending`.


## 20. Roadmap Suggestions

- Replace the card placeholder with a real provider (Stripe/Klarna) and webhooks to mark paid orders.
- DB‑driven retail shop: `retail_items` table with inventory and images + admin UI to manage.
- Per‑item modifiers editor in admin, to replace fallback logic with DB payloads.
- Category and item reordering (drag‑and‑drop, updates `position`).
- Reporting: Daily revenue/orders chart; export orders/ledger CSV from admin.
- Observability: error logging and tracing (Sentry, etc.).


## 21. Quick Start for New Developers

1. Copy `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Install deps: `npm i`.
3. Ensure Supabase CLI is installed and logged in (or run migrations in Supabase SQL editor):
   - `npm run migrate` (set `SUPABASE_ACCESS_TOKEN` in the shell if needed)
4. Create a public Storage bucket `item-images` for thumbnails (optional, for admin uploads).
5. Start dev: `npm run dev`.
6. Sign up a user at `/auth` (customers) and at `/staff-auth` (team). Set `staff_signup_code`/`admin_signup_code` in `settings` via SQL.


## 22. File Reference Highlights

- App composition: `src/App.tsx`
- Route guards: `src/components/AdminRoute.tsx`, `src/components/RoleEnforcer.tsx`
- Page header and footer: `src/components/PageHeader.tsx`, `src/components/Footer.tsx`
- Auth and roles: `src/hooks/useAuth.tsx`, `src/hooks/useRoles.ts`
- Admin pages: `src/pages/admin/*`
- Payment page: `src/pages/Payment.tsx`
- Retail shop: `src/pages/Retail.tsx`
- Customizations logic: `src/lib/customizations.ts`
- Supabase client/types: `src/integrations/supabase/*`


---
This documentation should give your team a comprehensive picture of the current system to continue feature development, integrations, and maintenance with confidence.

