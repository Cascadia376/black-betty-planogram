-- Named buyer, existing snapshot RLS, no change to the underlying assignments.
create function public.black_betty_ond_chain(expected_version bigint)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  snapshot public.black_betty_planning_snapshot%rowtype;
  actor uuid := auth.uid();
  operation constant text := '3ca65d6989292f8749e9f7e799f0abc97972bc8ba01a2b26892012a9873e1d8e';
  history jsonb;
  receipt jsonb;
  i integer := 0;
  final_version bigint;
begin
  if actor is null or coalesce(private.black_betty_role()::text,'') not in ('buyer','admin')
    or (current_setting('request.headers',true)::jsonb ->> 'origin') is distinct from 'https://black-betty-planogram.vercel.app'
  then raise exception 'Named Black Betty buyer session required'; end if;

  select * into strict snapshot from public.black_betty_planning_snapshot where singleton for update;
  if expected_version is null or expected_version not between 30 and 33 or snapshot.version <> expected_version
    or md5((snapshot.planning -> 'parksvilleOndPilot')::text) is distinct from 'c1827f3e2ec12722086e8e02f20bfb15'
    or md5((snapshot.planning - 'parksvilleOndPilot' - 'ond2026Chain')::text) <> '8b2221076a7660fdf405a745c9026611'
  then raise exception 'Reviewed snapshot changed'; end if;

  history := coalesce(snapshot.planning -> 'ond2026Chain','[]'::jsonb);
  if jsonb_array_length(history) <> expected_version - 30 then raise exception 'Receipt chain mismatch'; end if;
  for receipt in select value from jsonb_array_elements(history) loop
    if receipt->>'operation' is distinct from operation or receipt->>'action' is distinct from
      (case when i % 2 = 1 then 'undo' else 'apply' end)
      or (receipt->>'version')::bigint is distinct from 31+i or (receipt->>'actor')::uuid is null
    then raise exception 'Receipt chain mismatch'; end if;
    i := i + 1;
  end loop;
  receipt := jsonb_build_object('operation',operation,'action',case when expected_version % 2=1 then 'undo' else 'apply' end,
    'version',expected_version+1,'actor',actor,'recordedAt',clock_timestamp());
  update public.black_betty_planning_snapshot
    set planning=jsonb_set(planning,'{ond2026Chain}',history || jsonb_build_array(receipt))
    where singleton and version=expected_version returning version into strict final_version;
  if final_version <> expected_version+1 then raise exception 'Snapshot audit trigger mismatch'; end if;
  return final_version;
end $$;
revoke all on function public.black_betty_ond_chain(bigint) from public, anon;
grant execute on function public.black_betty_ond_chain(bigint) to authenticated;
