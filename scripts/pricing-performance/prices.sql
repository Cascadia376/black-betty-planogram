-- Source report date and POS selling price, independent of import timestamps.
with intent(sku) as (values :skus),
files as (
  select id,report_date from report_ingestion_files
  where report_type='inventory_on_hand' and store_id=:store and report_date between '2026-11-29' and '2026-12-01'
), observed as (
 select r.raw_data->>'Supplier SKU' sku,f.report_date,
        min(nullif(r.raw_data->>'Selling Price','')::numeric) price,
        count(distinct nullif(r.raw_data->>'Selling Price','')::numeric) prices,
        min(r.raw_data->>'Product') name
 from files f join report_staging_rows_v2 r on r.source_file_id=f.id and r.report_date=f.report_date
 join intent i on i.sku=r.raw_data->>'Supplier SKU'
 where lower(r.raw_data->>'Product Status')='active'
 group by 1,2
)
select sku,min(name) name,
 max(price) filter(where report_date='2026-11-29' and prices=1) old,
 max(price) filter(where report_date='2026-11-30' and prices=1) transition,
 max(price) filter(where report_date='2026-12-01' and prices=1) new
from observed group by sku order by sku
