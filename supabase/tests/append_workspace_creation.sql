-- Run as the database administrator in an isolated database after the migrations.
begin;
insert into auth.users (id) values
  ('a1000000-0000-4000-8000-000000000001'),
  ('a1000000-0000-4000-8000-000000000002');
set local role authenticated;

do $$
declare
  empty_workspace jsonb := '{"version":1,"disciplines":[],"lists":[],"listItems":[],"sessions":[],"activeListId":null}';
  discipline jsonb := '{
    "kind":"disciplines","record":{"id":"a2000000-0000-4000-8000-000000000001",
    "name":"Redes","category":"exatas","color":"#165944","createdAt":1}
  }';
  new_list jsonb := '{
    "kind":"lists","record":{"id":"a3000000-0000-4000-8000-000000000001",
    "name":"Estudos","color":"#165944","createdAt":2,"pendingItemId":"a4000000-0000-4000-8000-000000000001"},
    "items":[{"id":"a4000000-0000-4000-8000-000000000001","position":0,"originalPosition":0,
    "listId":"a3000000-0000-4000-8000-000000000001","disciplineId":"a2000000-0000-4000-8000-000000000001"}]
  }';
  completed jsonb := '{
    "id":"a5000000-0000-4000-8000-000000000001",
    "status":"concluida","type":"teorica","topic":"Redes","notes":"",
    "startedAt":"2026-12-07T12:00:00Z","endedAt":"2026-12-07T12:30:00Z",
    "startOffset":180,"endOffset":180,"registeredAt":1796558400000,"freeDiscipline":null,
    "listId":"a3000000-0000-4000-8000-000000000001","disciplineId":"a2000000-0000-4000-8000-000000000001"
  }';
  feed jsonb;
begin
  if has_function_privilege('anon', 'public.append_workspace_creation(jsonb)', 'EXECUTE')
    or has_table_privilege('authenticated', 'study_sync.creation_receipts', 'SELECT, INSERT') then
    raise exception 'Unexpected creation privileges';
  end if;
  perform set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
  perform public.import_initial_workspace('a6000000-0000-4000-8000-000000000001', empty_workspace);
  if public.append_workspace_creation(new_list) <> 'dependency_missing'
    or public.read_workspace_changes()->>'cursor' <> '0' then
    raise exception 'The incomplete list leaked into the feed';
  end if;

  if public.append_workspace_creation(discipline) <> 'accepted'
    or public.append_workspace_creation(new_list) <> 'accepted'
    or public.append_workspace_creation(new_list) <> 'accepted'
    or public.append_workspace_creation(jsonb_set(new_list, '{record,name}', '"Outro nome"')) <> 'conflict'
    or public.append_completed_session(completed) <> 'accepted' then
    raise exception 'Creation, replay or dependent session failed';
  end if;
  feed := public.read_workspace_changes();
  if jsonb_array_length(feed->'revisions'->0->'changes') <> 4
    or not (feed->'revisions'->0->'changes' @> jsonb_build_array(
      jsonb_build_object('kind', 'lists', 'value', new_list->'record'),
      jsonb_build_object('kind', 'listItems', 'value', new_list->'items'->0),
      jsonb_build_object('kind', 'disciplines', 'value', discipline->'record'),
      jsonb_build_object('kind', 'sessions', 'value', completed)
    )) then
    raise exception 'Stored records or links differ from the original payload: %', feed;
  end if;

  perform set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000002', true);
  perform public.import_initial_workspace('a6000000-0000-4000-8000-000000000002', empty_workspace);
  if public.append_workspace_creation(new_list) <> 'dependency_missing' then
    raise exception 'Creation used another account''s discipline or receipt';
  end if;
end;
$$;

rollback;
