-- A known opening price and no observed price change are required for controls.
with skus(sku) as (values :skus)
select s.sku,opening.retail_price opening,
 coalesce((select json_agg(json_build_array((h.valid_from at time zone 'America/Vancouver')::date,h.retail_price) order by h.valid_from)
 from inventory_price_history h where h.sku=s.sku and h.store_id=:store
 and h.valid_from>='2026-11-02 00:00 America/Vancouver'::timestamptz
 and h.valid_from<(:end::date+2)::timestamp at time zone 'America/Vancouver'), '[]') events
from skus s left join lateral (
 select retail_price from inventory_price_history h where h.sku=s.sku and h.store_id=:store
 and h.valid_from<'2026-11-02 00:00 America/Vancouver'::timestamptz order by valid_from desc limit 1
) opening on true order by s.sku
