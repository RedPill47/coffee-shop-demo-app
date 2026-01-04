# Café Aroma

Café Aroma is a cafe/coffee shop web application that combines an online menu and checkout with back‑office tools for staff and admins. It streamlines ordering, inventory/issue reporting, promotions, and operational reporting in a single, role‑aware platform.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Scope & Goals

- Customer‑facing
  - Browse menu, customize items, add to cart, and checkout.
  - **Guest checkout** - Place orders without creating an account.
  - Retail shop for beans and equipment with size/grind options.
  - See applied promotions (e.g., "10% OFF Americano") on items and at checkout.
  - Loyalty points system with points redemption at checkout.
- Staff‑facing
  - Report "Missing/Low" ingredients and items in a few clicks.
  - View current issues to keep operations flowing.
  - Kitchen display for active orders.
  - Shift notes management.
- Admin/Manager‑facing
  - Manage promotions (percent/fixed), set windows, and target item/category/all.
  - Review issues (open details, resolve/ignore) and view archived issues.
  - Sales and issues reporting; manage items, customers, and team.
  - **Invite code system** - Generate unique invite codes for staff, manager, and admin roles.
  - Inventory management with reorder suggestions.
  - Refund processing and audit logging.

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS + shadcn/ui (Radix)
- Supabase (Auth, Postgres, Row‑Level Security)
- React Query for data fetching/caching

## Getting Started (Local)

Prereqs:
- Node.js 18+ and npm
- Supabase project (URL + publishable key)
- Supabase CLI (optional, for migrations)

Setup:

```bash
npm install
cp .env.example .env   # add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

Database migrations:
- **Recommended**: Use the migration script: `npm run migrate`
  - This will link to your Supabase project and apply all pending migrations.
  - See `SETUP_NEW_SUPABASE.md` for detailed setup instructions.
- **Alternative**: Apply all SQL under `supabase/migrations` using the Supabase SQL editor.
- Ensure a single row exists in `public.settings` (migrations create it) — this holds app config.

## Key Features

- Menu & Customization
  - Dynamic options with required/optional rules and live price math.
  - Bean selection for coffee items based on category mapping.
  - Promotions visible on item cards (discounted price + strike‑through original + badge).
- Cart & Checkout
  - Cart totals computed from final item prices (base + modifiers ± promos).
  - Order summary and tax preview.
  - **Guest checkout** - Customers can place orders without creating an account.
  - Guest orders can be linked to accounts later for loyalty points.
- Promotions
  - Create percent/fixed discounts, time‑windowed.
  - Target a specific item, a category, or all items.
  - Stacking behavior: percent discounts apply multiplicatively; fixed amounts subtract; never below zero.
  - Shown on Menu, in Customize dialog (with discount breakdown), and applied at add‑to‑cart.
- Issues (Stock/Operations)
  - Staff can report missing/low stock and ingredients quickly.
  - Admins/Managers review a focused "Active" list (unresolved "Missing"), open details, and resolve/ignore; archived list for history.
- Retail Shop
  - Beans (size/grind) and equipment with promo support (global promos) and price badges.
- Loyalty System
  - Points earned on paid orders.
  - Points redemption at checkout.
  - Automatic refund of points on order cancellation.

## Admin Area & Roles

Admin area is at `/admin` with routes for Orders, Items, Promotions, Sales, Issues, Customers, Team, Inventory, Refund Requests, and Audit Log. Access is role‑based via Supabase `user_roles` table.

### Roles

- **Admin** - Full access to all admin features
- **Manager** - Same rights as admin (full access)
- **Staff** - Limited access (kitchen view, issues reporting, shift notes)
- **Customer** - Customer-facing features only

### Invite Code System


The application uses an invite code system for staff, manager, and admin roles:

1. Admins/Managers can generate invite codes from `/admin/team`
2. Each code is unique, single-use, and has an expiration date
3. The role is embedded in the code (users cannot select their role)
4. Used codes are tracked and cannot be reused

### First Admin Setup

To create your first admin user:

1. Sign up as a regular user through the app
2. In Supabase SQL editor, run:

```sql
-- Replace with the auth.users.id of your user
INSERT INTO public.user_roles (user_id, role)
VALUES ('<USER_UUID>', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```

Alternatively, use the invite code system:

1. Generate an admin invite code from the database
2. Use it during signup at `/staff-auth`

## Environment & Scripts

- `npm run dev` – start Vite dev server
- `npm run build` – build for production
- `npm run migrate` – apply database migrations via Supabase CLI

Required env in `.env`:

```env
VITE_SUPABASE_URL=...                # your Supabase project URL
VITE_SUPABASE_PUBLISHABLE_KEY=...    # your Supabase anon/public key
```

## Database Migrations


Migrations are located in `supabase/migrations/` and are applied using:
- **CLI method** (recommended): `npm run migrate`
- **Manual method**: Copy SQL from migration files and run in Supabase SQL editor

See `SETUP_NEW_SUPABASE.md` for detailed instructions on setting up a new Supabase project.

## Notes

- **RLS (Row Level Security)**: Policies enforce least‑privilege access. Guest orders are handled via a database function that bypasses RLS.
- **Guest Checkout**: Uses `create_guest_order()` function to allow anonymous order creation without RLS conflicts.
- **Invite Codes**: Replaced the old signup code system. Codes are generated, tracked, and validated during signup.
- **Manager Role**: Has identical permissions to admin role for all operations.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Contributing

See [CONTRIBUTING.md](docs/CONTRIBUTING.md) for guidelines on contributing to this project.

## Security

See [SECURITY.md](SECURITY.md) for information about reporting security vulnerabilities.

