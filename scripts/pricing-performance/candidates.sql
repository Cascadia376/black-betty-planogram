-- Shortlist fallback controls using only the four weeks before treatment.
with intent(sku) as (values :skus),
volume as (
 select sku,min(category) category,sum(quantity_sold) units,
 sum(gross_revenue)/nullif(sum(units_sold),0) price
 from productdailysales where store_id=:store and sales_date between '2026-11-02' and '2026-11-29'
 group by sku having sum(quantity_sold)>0
)
select i.sku,array(select c.sku from volume c where c.category=t.category and c.sku not in (select sku from intent)
 and c.price between t.price*0.75 and t.price*1.25 and c.units between t.units*0.5 and t.units*2
 and c.sku ~ '^[0-9]+$'
 order by abs(c.units-t.units),abs(c.price-t.price),c.sku limit 3) peers
from intent i left join volume t on t.sku=i.sku order by i.sku
