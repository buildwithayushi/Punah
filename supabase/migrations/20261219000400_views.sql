-- =============================================================================
-- SpotDeal - Phase 1 - 0004 views
-- A read-friendly projection of listings for the marketplace grid.
-- =============================================================================

-- security_invoker = true means the view runs with the CALLER's permissions and
-- therefore respects the RLS policies on the underlying tables. Without this the
-- view owner (postgres) would silently bypass RLS and leak other people's rows.
create or replace view public.listings_public
with (security_invoker = true)
as
select
  l.id,
  l.college_id,
  l.seller_id,
  l.title,
  l.description,
  l.category_id,
  c.name  as category_name,
  l.condition,
  l.price,
  l.original_price,
  l.pickup_point,
  -- Raw status, kept for the owner's dashboard.
  l.status,
  -- effective_status is what buyers should trust: a reservation that has already
  -- expired counts as available again, even before any background job cleans up.
  case
    when l.status = 'reserved'
         and (l.reserved_until is null or l.reserved_until <= now())
      then 'available'
    else l.status
  end as effective_status,
  l.reserved_until,
  l.created_at,
  l.updated_at,
  p.name       as seller_name,
  p.avatar_url as seller_avatar_url,
  p.department as seller_department,
  p.hostel     as seller_hostel
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id;
-- Deliberately NOT exposed here: reserved_by, sold_to, last_confirmed_at and
-- the seller's whatsapp_number. Those are private / revealed only via RPC.
