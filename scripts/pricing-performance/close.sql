-- Stellar end-of-day Sales Total and Sales by Product Subtotal are independently reported.
with totals as (
  select f.report_date, f.report_type,
         round((case when f.report_type='end_of_day_sales' then last_row.raw_data->>'Sales Total'
                     else last_row.raw_data->>'Subtotal' end)::numeric,2) amount
  from report_ingestion_files f
  cross join lateral (
    select r.raw_data from report_staging_rows_v2 r
    where r.source_file_id=f.id and r.report_date=f.report_date
    order by r.row_number desc limit 1
  ) last_row
  where f.store_id=:store and f.report_date between :start and :end and f.rows_staged>0
    and f.validation_status='valid' and f.report_type in ('sales_by_product','end_of_day_sales')
)
select report_date as day, count(*) files,
       max(amount) filter(where report_type='sales_by_product') sales,
       max(amount) filter(where report_type='end_of_day_sales') eod
from totals group by report_date order by report_date
