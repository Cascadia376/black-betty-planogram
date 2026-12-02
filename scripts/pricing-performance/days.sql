-- One store, bounded dates. Work in selling units. Subtotal already excludes tax and deposits.
with skus(sku) as (values :skus), dates as (
 select d::date as day from generate_series(:start::date,:end::date,interval '1 day') d
), files as (
 select report_date as day,min(id::text)::uuid id,
 min(rows_staged) staged,min((metadata->'parser_metadata'->>'row_count')::int) parsed,min(rows_loaded) loaded_count,
 count(*)=1 and bool_and(status='loaded' and validation_status='valid' and rows_loaded>0
 and coalesce((metadata->'load_result'->'detail'->>'skipped_rows')::int,99)<=1) loaded
 from report_ingestion_files where store_id=:store and report_type='sales_by_product'
 and report_date between :start and :end group by 1
), complete as (
 select f.day, f.loaded and count(r.id)>0 and count(r.id)=f.staged and count(r.id)=f.parsed and
 count(distinct r.raw_data->>'Supplier SKUs') filter(where r.raw_data->>'Supplier SKUs' ~ '[^ ]' and upper(r.raw_data->>'Supplier SKUs') not in ('TOTAL','TOTALS'))=f.loaded_count and
 count(*) filter(where upper(trim(coalesce(r.raw_data->>'Supplier SKUs',''))) in ('','TOTAL','TOTALS')
 and nullif(r.raw_data->>'Product','') is not null and upper(trim(r.raw_data->>'Product')) not in ('TOTAL','TOTALS'))=0 as ok
 from files f left join report_staging_rows_v2 r on r.source_file_id=f.id and r.report_date=f.day group by f.day,f.loaded,f.staged,f.parsed,f.loaded_count
), sales as (
 select f.day,s.sku,sum(nullif(r.raw_data->>'Net Sold','')::numeric) units,
 sum(nullif(r.raw_data->>'Subtotal','')::numeric) net,sum(nullif(r.raw_data->>'Total Cost','')::numeric) cost,
 bool_and(nullif(r.raw_data->>'Net Sold','') is not null and nullif(r.raw_data->>'Subtotal','') is not null
 and nullif(r.raw_data->>'Total Cost','') is not null and nullif(r.raw_data->>'Gross Profit','') is not null
 and abs((r.raw_data->>'Subtotal')::numeric-(r.raw_data->>'Total Cost')::numeric-(r.raw_data->>'Gross Profit')::numeric)<=0.05
 and ((r.raw_data->>'Net Sold')::numeric=0 or (r.raw_data->>'Total Cost')::numeric/nullif((r.raw_data->>'Net Sold')::numeric,0)>0)) as cost_ok,
 sum(abs(nullif(r.raw_data->>'Total Discount','')::numeric)) discount
 from files f join report_staging_rows_v2 r on r.source_file_id=f.id and r.report_date=f.day
 join skus s on s.sku=r.raw_data->>'Supplier SKUs' group by 1,2
), flyer as (
 select distinct sku,make_date(flyer_year,flyer_month,1) as month from pricing_flyer_latest_rows where is_product_row
), obs as (
 select s.sku,d.day,
 case when a.sku is not null then a.units when f.ok then 0 end units,
 case when a.sku is not null then a.net when f.ok then 0 end net,
 case when a.cost_ok then a.cost when a.sku is null and f.ok then 0 end cost,
 concat_ws(',',case when not coalesce(f.ok,false) then 'Missing or partial sales feed' end,
 case when a.sku is not null and not coalesce(a.cost_ok,false) then 'Missing or suspect cost' end,
 case when v.quantity_on_hand_units is null then 'Inventory missing' when v.quantity_on_hand_units<=0 or exists
 (select 1 from inventory_stockout_event e where e.store_id=:store and e.sku=s.sku and d.day between e.started_on and coalesce(e.ended_on,d.day))
 then 'Stockout' end,
 case when p.sku is not null then 'Flyer or points offer' end,
 case when a.discount>0 then 'Discount observed' end,
 case when exists(select 1 from pricing_promotions pp where pp.sku=s.sku and d.day between pp.effective_from and coalesce(pp.effective_to,d.day))
 then 'Pricing promotion' end) flags
 from skus s cross join dates d left join complete f on f.day=d.day
 left join sales a on a.sku=s.sku and a.day=d.day left join inventory_daily_snapshot v on v.sku=s.sku
 and v.store_id=:store and v.snapshot_date=d.day left join flyer p on p.sku=s.sku and p.month=date_trunc('month',d.day)::date
)
select sku,json_agg(json_build_array(units,net,cost,flags) order by day) days from obs group by sku order by sku
