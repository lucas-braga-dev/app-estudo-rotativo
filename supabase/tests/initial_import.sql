-- Run as the database administrator in an isolated database after the migration.
begin;

insert into auth.users (id) values
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002');

set local role authenticated;

do $$
declare
  first_payload jsonb := '{
    "version": 1,
    "activeListId": "20000000-0000-4000-8000-000000000001",
    "disciplines": [{"id": "30000000-0000-4000-8000-000000000001", "name": "História"}],
    "lists": [
      {"id": "20000000-0000-4000-8000-000000000001", "name": "Estudos"},
      {"id": "20000000-0000-4000-8000-000000000002", "name": "Estudos - local"}
    ],
    "listItems": [],
    "sessions": []
  }';
  second_payload jsonb := '{
    "version": 1,
    "activeListId": "20000000-0000-4000-8000-000000000003",
    "disciplines": [{"id": "30000000-0000-4000-8000-000000000002", "name": "História"}],
    "lists": [{"id": "20000000-0000-4000-8000-000000000003", "name": "Estudos"}],
    "listItems": [{
      "id": "40000000-0000-4000-8000-000000000001",
      "listId": "20000000-0000-4000-8000-000000000003",
      "disciplineId": "30000000-0000-4000-8000-000000000002"
    }],
    "sessions": [{
      "id": "50000000-0000-4000-8000-000000000001",
      "listId": "20000000-0000-4000-8000-000000000003",
      "disciplineId": "30000000-0000-4000-8000-000000000002",
      "status": "concluida",
      "notes": "Revisar"
    }]
  }';
  first_operation uuid := '60000000-0000-4000-8000-000000000001';
  second_operation uuid := '60000000-0000-4000-8000-000000000002';
  result jsonb;
begin
  if has_function_privilege('anon', 'public.import_initial_workspace(uuid,jsonb)', 'EXECUTE')
    or has_table_privilege('authenticated', 'study_sync.records', 'SELECT, INSERT, UPDATE, DELETE') then
    raise exception 'Unexpected direct privileges';
  end if;

  perform set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
  result := public.import_initial_workspace(first_operation, first_payload);
  if result is distinct from first_payload then
    raise exception 'The first import should preserve names and active list';
  end if;

  begin
    perform public.import_initial_workspace(second_operation, jsonb_set(second_payload,
      '{listItems,0,disciplineId}', '"30000000-0000-4000-8000-000000000099"'));
    raise exception 'Invalid item reference was accepted';
  exception when invalid_parameter_value then
    null;
  end;

  result := public.import_initial_workspace(second_operation, second_payload);
  if jsonb_array_length(result->'lists') <> 3
    or result->'lists'->2->>'name' is distinct from 'Estudos - local 2'
    or result->'activeListId' is distinct from first_payload->'activeListId'
    or result->'sessions' is distinct from second_payload->'sessions'
    or result->'listItems' is distinct from second_payload->'listItems'
    or jsonb_array_length(result->'disciplines') <> 2
    or result is distinct from public.import_initial_workspace(second_operation, second_payload) then
    raise exception 'Second import changed references, selection or replay behavior';
  end if;

  begin
    perform public.import_initial_workspace(second_operation, first_payload);
    raise exception 'Conflicting replay was accepted';
  exception when invalid_parameter_value then
    null;
  end;

  perform set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
  result := public.import_initial_workspace(second_operation, second_payload);
  if result is distinct from second_payload then
    raise exception 'Import returned data from another account';
  end if;
end;
$$;

rollback;
