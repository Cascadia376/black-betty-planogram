-- Named buyer, existing snapshot RLS, no change to the underlying assignments.
create function public.black_betty_parksville_ond_pilot(expected_version bigint)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  snapshot public.black_betty_planning_snapshot%rowtype;
  actor uuid := auth.uid();
  operation constant text := '43d390cccd7a472a6f709888ef0dbe5314dc6ad2407caf64a4f4a30dd5d0e684';
  history jsonb;
  receipt jsonb;
  i integer := 0;
  final_version bigint;
begin
  if actor is null or coalesce(private.black_betty_role()::text,'') not in ('buyer','admin')
    or (current_setting('request.headers',true)::jsonb ->> 'origin') is distinct from 'https://black-betty-planogram.vercel.app'
  then raise exception 'Named Black Betty buyer session required'; end if;

  select * into strict snapshot from public.black_betty_planning_snapshot where singleton for update;
  if expected_version is null or expected_version not between 27 and 30 or snapshot.version <> expected_version
    or md5((snapshot.planning - 'parksvilleOndPilot')::text) <> '8b2221076a7660fdf405a745c9026611'
  then raise exception 'Reviewed snapshot changed'; end if;

  history := coalesce(snapshot.planning -> 'parksvilleOndPilot','[]'::jsonb);
  if jsonb_array_length(history) <> expected_version - 27 then raise exception 'Receipt chain mismatch'; end if;
  for receipt in select value from jsonb_array_elements(history) loop
    if receipt->>'operation' is distinct from operation or receipt->>'action' is distinct from
      (case when i % 2 = 1 then 'undo' else 'apply' end)
      or (receipt->>'version')::bigint is distinct from 28+i or (receipt->>'actor')::uuid is null
    then raise exception 'Receipt chain mismatch'; end if;
    i := i + 1;
  end loop;
  receipt := jsonb_build_object('operation',operation,'action',case when expected_version % 2=0 then 'undo' else 'apply' end,
    'version',expected_version+1,'actor',actor,'recordedAt',clock_timestamp());
  update public.black_betty_planning_snapshot
    set planning=jsonb_set(planning,'{parksvilleOndPilot}',history || jsonb_build_array(receipt))
    where singleton and version=expected_version returning version into strict final_version;
  if final_version <> expected_version+1 then raise exception 'Snapshot audit trigger mismatch'; end if;
  return final_version;
end $$;
revoke all on function public.black_betty_parksville_ond_pilot(bigint) from public, anon;
grant execute on function public.black_betty_parksville_ond_pilot(bigint) to authenticated;
