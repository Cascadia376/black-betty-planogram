-- Closing POS prices for frozen treated and control pairs on each appended business date.
with skus(sku) as (values :skus)
select r.report_date as day,s.sku,
 case when count(distinct nullif(r.raw_data->>'Selling Price','')::numeric)=1
 and bool_and(nullif(r.raw_data->>'Selling Price','') is not null)
 then min((r.raw_data->>'Selling Price')::numeric) end price
from report_ingestion_files f join report_staging_rows_v2 r on r.source_file_id=f.id and r.report_date=f.report_date
join skus s on s.sku=r.raw_data->>'Supplier SKU'
where f.store_id=:store and f.report_type='inventory_on_hand' and f.report_date between :start and :end
and lower(r.raw_data->>'Product Status')='active'
group by r.report_date,s.sku
