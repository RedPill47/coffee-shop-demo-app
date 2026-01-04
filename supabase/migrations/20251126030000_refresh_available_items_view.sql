-- Refresh available_items view to include new inventory fields
-- View was originally created before track_inventory/stock_quantity columns existed,
-- so those fields were not exposed to clients (showing "Not tracked" in staff menu).

-- Drop the view first to avoid column name conflicts when structure changes
DROP VIEW IF EXISTS public.available_items;

-- Recreate the view with all current columns from items table
CREATE VIEW public.available_items AS
SELECT
  i.*,
  is_item_available_now(
    i.availability_start,
    i.availability_end,
    i.available_days
  ) AS is_available_now
FROM public.items i
WHERE i.active = TRUE;

-- Regrant permissions
GRANT SELECT ON public.available_items TO anon, authenticated;

