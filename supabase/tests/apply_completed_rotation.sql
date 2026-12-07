-- Run as the database administrator in an isolated database after the migrations.
begin;
insert into auth.users (id) values
  ('91000000-0000-4000-8000-000000000001'),
  ('91000000-0000-4000-8000-000000000002');
set local role authenticated;

do $$
declare
  list_id uuid := '92000000-0000-4000-8000-000000000001';
  first_item uuid := '93000000-0000-4000-8000-000000000001';
  second_item uuid := '93000000-0000-4000-8000-000000000002';
  first_discipline uuid := '94000000-0000-4000-8000-000000000001';
  second_discipline uuid := '94000000-0000-4000-8000-000000000002';
  account_id uuid;
  initial_payload jsonb;
  first_session jsonb;
  same_turn jsonb;
  next_turn jsonb;
  new_lap jsonb;
  feed jsonb;
  list_body jsonb;
  sessions integer;
begin
  if has_function_privilege('authenticated', 'study_sync.store_completed_session(jsonb)', 'EXECUTE')
    or has_function_privilege('authenticated', 'study_sync.advance_completed_rotation(uuid,uuid)', 'EXECUTE') then
    raise exception 'Unexpected internal rotation privileges';
  end if;
  initial_payload := jsonb_build_object(
    'version', 1, 'activeListId', list_id, 'sessions', '[]'::jsonb,
    'lists', jsonb_build_array(jsonb_build_object('id', list_id, 'name', 'Estudos', 'pendingItemId', first_item)),
    'disciplines', jsonb_build_array(jsonb_build_object('id', first_discipline), jsonb_build_object('id', second_discipline)),
    'listItems', jsonb_build_array(
      jsonb_build_object('id', first_item, 'listId', list_id, 'disciplineId', first_discipline, 'position', 0),
      jsonb_build_object('id', second_item, 'listId', list_id, 'disciplineId', second_discipline, 'position', 1)
    )
  );
  first_session := '{
    "id": "95000000-0000-4000-8000-000000000001",
    "status": "concluida", "type": "teorica", "topic": "Redes", "notes": "",
    "startedAt": "2026-12-06T12:00:00.000Z", "endedAt": "2026-12-06T12:30:00.000Z",
    "startOffset": 180, "endOffset": 180, "registeredAt": 1796558400000, "freeDiscipline": null
  }'::jsonb || jsonb_build_object(
    'listId', list_id, 'disciplineId', first_discipline,
    'rotationCompletion', jsonb_build_object('generation', list_id, 'step', 0, 'itemId', first_item)
  );
  same_turn := jsonb_set(first_session, '{id}', '"95000000-0000-4000-8000-000000000002"');
  next_turn := first_session || jsonb_build_object(
    'id', '95000000-0000-4000-8000-000000000003', 'disciplineId', second_discipline,
    'rotationCompletion', jsonb_build_object('generation', list_id, 'step', 1, 'itemId', second_item)
  );
  new_lap := jsonb_set(
    jsonb_set(first_session, '{id}', '"95000000-0000-4000-8000-000000000004"'), '{rotationCompletion,step}', '2'
  );

  foreach account_id in array array[
    '91000000-0000-4000-8000-000000000001'::uuid,
    '91000000-0000-4000-8000-000000000002'::uuid
  ] loop
    perform set_config('request.jwt.claim.sub', account_id::text, true);
    perform public.import_initial_workspace('96000000-0000-4000-8000-000000000001', initial_payload);
    if right(account_id::text, 1) = '1' then
      perform public.append_completed_session(first_session);
      perform public.append_completed_session(same_turn);
    else
      perform public.append_completed_session(same_turn);
      perform public.append_completed_session(first_session);
    end if;
    perform public.append_completed_session(first_session);
    feed := public.read_workspace_changes();
    select value->'value' into list_body from jsonb_array_elements(feed->'revisions'->0->'changes')
    where value->>'kind' = 'lists';
    if list_body->>'pendingItemId' is distinct from second_item::text
      or list_body#>>'{rotationTurn,step}' is distinct from '1' then
      raise exception 'Two sessions for the same turn advanced incorrectly: %', list_body;
    end if;

    perform public.append_completed_session(new_lap);
    select value->'value' into list_body
    from jsonb_array_elements(public.read_workspace_changes()->'revisions'->0->'changes')
    where value->>'kind' = 'lists';
    if list_body#>>'{rotationTurn,step}' is distinct from '1' then
      raise exception 'A later lap skipped an unfinished turn';
    end if;
    perform public.append_completed_session(next_turn);
    feed := public.read_workspace_changes();
    select value->'value' into list_body from jsonb_array_elements(feed->'revisions'->0->'changes')
    where value->>'kind' = 'lists';
    select count(*) into sessions from jsonb_array_elements(feed->'revisions'->0->'changes')
    where value->>'kind' = 'sessions';
    if sessions <> 4 or list_body->>'pendingItemId' is distinct from second_item::text
      or list_body#>>'{rotationTurn,step}' is distinct from '3' then
      raise exception 'Out-of-order turns or another lap were lost: %, %', list_body, sessions;
    end if;
  end loop;
end;
$$;

rollback;
