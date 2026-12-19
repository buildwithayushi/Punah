-- =============================================================================
-- SpotDeal - real data, part 2: feed images + buyer-requests view
-- =============================================================================
-- 1) listings_public gains thumb_images / full_images (arrays of Storage paths).
--    A single query can now render a card (seller + images) with no extra round
--    trip and no ambiguous PostgREST embeds (listings has three FKs to profiles).
-- 2) requests_public exposes each buyer request with the requester's name,
--    hostel and category, mirroring listings_public.
--
-- Safe to run more than once. Replacing a view keeps its existing grants, but
-- the search_listings return type changes, so it is dropped and recreated.
-- =============================================================================


-- ---------------------------------------------------------------------------
-- 1) listings_public: add the image arrays
-- ---------------------------------------------------------------------------
-- search_listings returns setof listings_public, so drop it first (its row
-- type is about to change) and recreate it below.
drop function if exists public.search_listings(text, integer);

-- create or replace view may only ADD columns, and only at the end.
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
  c.name as category_name,
  l.condition,
  l.price,
  l.original_price,
  l.pickup_point,
  l.status,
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
  h.name       as seller_hostel,
  h.id         as seller_hostel_id,
  h.type       as seller_hostel_type,
  p.batch_year as seller_batch_year,
  -- appended: ~400px thumbnails (feeds) and ~1200px full images (detail page)
  coalesce(
    (select array_agg(li.thumb_path order by li.position, li.created_at)
       from public.listing_images li where li.listing_id = l.id),
    '{}'::text[]
  ) as thumb_images,
  coalesce(
    (select array_agg(li.full_path order by li.position, li.created_at)
       from public.listing_images li where li.listing_id = l.id),
    '{}'::text[]
  ) as full_images
from public.listings l
left join public.categories c on c.id = l.category_id
left join public.profiles   p on p.id = l.seller_id
left join public.hostels    h on h.id = p.hostel_id;

-- Recreate the search function against the new view shape.
create or replace function public.search_listings(p_query text, p_limit integer default 30)
returns setof public.listings_public
language sql
stable
security invoker
set search_path = public, extensions, pg_temp
as $$
  select v.*
  from public.listings_public v
  where v.effective_status <> 'sold'
    and (
      coalesce(p_query, '') = ''
      or v.title ilike '%' || p_query || '%'
      or v.description ilike '%' || p_query || '%'
      or v.title % p_query
      or word_similarity(p_query, v.title) > 0.4
    )
  order by
    greatest(
      similarity(coalesce(v.title, ''), coalesce(p_query, '')),
      word_similarity(coalesce(p_query, ''), coalesce(v.title, ''))
    ) desc,
    v.created_at desc
  limit greatest(p_limit, 1);
$$;

grant execute on function public.search_listings(text, integer) to authenticated;


-- ---------------------------------------------------------------------------
-- 2) requests_public: buyer requests + requester name / hostel / category
-- ---------------------------------------------------------------------------
create or replace view public.requests_public
with (security_invoker = true)
as
select
  r.id,
  r.college_id,
  r.requester_id,
  r.title,
  r.description,
  r.category_id,
  c.name as category_name,
  r.budget,
  r.expires_at,
  r.status,
  r.created_at,
  p.name       as requester_name,
  p.avatar_url as requester_avatar_url,
  h.id         as requester_hostel_id,
  h.name       as requester_hostel,
  h.type       as requester_hostel_type
from public.requests r
left join public.categories c on c.id = r.category_id
left join public.profiles   p on p.id = r.requester_id
left join public.hostels    h on h.id = p.hostel_id;

grant select on public.requests_public to authenticated;


-- =============================================================================
-- Done.
-- =============================================================================

notify pgrst, 'reload schema';
