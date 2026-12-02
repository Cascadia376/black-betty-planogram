create table public.black_betty_pricing_scorecards (
  edition text not null,
  as_of date not null,
  report jsonb not null,
  primary key (edition, as_of),
  check (report ? 'spec' and report ? 'days' and report ? 'asOf'),
  check (report->>'asOf' = to_char(as_of, 'YYYY-MM-DD')),
  check (report->'spec'->>'version' = edition)
);

alter table public.black_betty_pricing_scorecards enable row level security;
revoke all on public.black_betty_pricing_scorecards from public, anon, authenticated;
grant select on public.black_betty_pricing_scorecards to authenticated;

create policy "Active Black Betty buyers and admins can read pricing reports"
on public.black_betty_pricing_scorecards for select to authenticated
using ((select private.black_betty_role()) in ('buyer', 'admin'));
