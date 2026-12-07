begin;

create index completed_sessions_by_turn on study_sync.records (
  owner_id, (body->>'listId'), (body#>>'{rotationCompletion,generation}'), (body#>'{rotationCompletion,step}')
) where kind = 'sessions' and body ? 'rotationCompletion';

create function study_sync.advance_completed_rotation(p_owner_id uuid, p_list_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  list_body jsonb;
  generation text;
  step numeric;
  item_ids text[];
  discipline_ids text[];
  pending_index integer;
  advanced boolean := false;
begin
  select r.body into list_body from study_sync.records r
  where r.owner_id = p_owner_id and r.kind = 'lists' and r.id = p_list_id;
  if not found then return; end if;

  generation := list_body#>>'{rotationTurn,generation}';
  if not (list_body ? 'rotationTurn') then
    generation := p_list_id::text;
    step := 0;
  elsif generation is not null and jsonb_typeof(list_body#>'{rotationTurn,step}') = 'number' then
    step := (list_body#>>'{rotationTurn,step}')::numeric;
  end if;
  if step is null or step < 0 or trunc(step) <> step then return; end if;

  select array_agg(r.id::text order by r.body->'position', r.id),
         array_agg(r.body->>'disciplineId' order by r.body->'position', r.id)
  into item_ids, discipline_ids
  from study_sync.records r
  where r.owner_id = p_owner_id and r.kind = 'listItems' and r.body->>'listId' = p_list_id::text;
  if item_ids is null then return; end if;

  pending_index := coalesce(array_position(item_ids, list_body->>'pendingItemId'), 1);
  -- A later offline turn may already be stored. Drain only consecutive turns
  -- of this generation, using the current order and the current pending item.
  while step < 9007199254740991 and exists (
    select 1 from study_sync.records r
    join study_sync.completed_session_receipts receipt
      on receipt.owner_id = r.owner_id and receipt.session_id = r.id
    where r.owner_id = p_owner_id and r.kind = 'sessions' and r.body ? 'rotationCompletion'
      and r.body->>'listId' = p_list_id::text
      and r.body#>>'{rotationCompletion,generation}' = generation
      and r.body#>'{rotationCompletion,step}' = to_jsonb(step)
      and r.body#>>'{rotationCompletion,itemId}' = item_ids[pending_index]
      and r.body->>'disciplineId' = discipline_ids[pending_index]
  ) loop
    step := step + 1;
    pending_index := pending_index % cardinality(item_ids) + 1;
    advanced := true;
  end loop;

  if advanced then
    update study_sync.records
    set body = list_body || jsonb_build_object(
      'pendingItemId', item_ids[pending_index],
      'rotationTurn', jsonb_build_object('generation', generation, 'step', step)
    )
    where owner_id = p_owner_id and kind = 'lists' and id = p_list_id;
  end if;
end;
$$;

alter function study_sync.append_completed_session(jsonb) rename to store_completed_session;
revoke all on function study_sync.store_completed_session(jsonb) from public, anon, authenticated;

create function study_sync.append_completed_session(p_session jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  incoming_id uuid := (p_session->>'id')::uuid;
  list_id uuid := (p_session->>'listId')::uuid;
  already_stored boolean;
  result text;
begin
  -- Hold the account lock across the receipt check, ingestion and rotation.
  perform 1 from study_sync.workspaces where owner_id = caller_id for update;
  select exists (
    select 1 from study_sync.records r
    where r.owner_id = caller_id and r.kind = 'sessions' and r.id = incoming_id
  ) or exists (
    select 1 from study_sync.completed_session_receipts r
    where r.owner_id = caller_id and r.session_id = incoming_id
  ) into already_stored;

  result := study_sync.store_completed_session(p_session);
  if result = 'accepted' and not already_stored and list_id is not null
    and jsonb_typeof(p_session->'rotationCompletion') = 'object' then
    perform study_sync.advance_completed_rotation(caller_id, list_id);
  end if;
  return result;
end;
$$;

create or replace function public.append_completed_session(p_session jsonb)
returns text
language sql
security invoker
set search_path = ''
as $$
  select study_sync.append_completed_session(p_session);
$$;

revoke all on function study_sync.advance_completed_rotation(uuid, uuid) from public, anon, authenticated;
revoke all on function study_sync.append_completed_session(jsonb) from public, anon, authenticated;
grant execute on function study_sync.append_completed_session(jsonb) to authenticated;

commit;
