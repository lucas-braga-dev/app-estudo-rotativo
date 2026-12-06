-- Run as the database administrator in an isolated database after the migrations.
begin;
insert into auth.users (id) values
  ('71000000-0000-4000-8000-000000000001'),
  ('71000000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000001', true);

select public.import_initial_workspace('72000000-0000-4000-8000-000000000001', '{
  "version": 1,
  "disciplines": [{"id": "73000000-0000-4000-8000-000000000001", "name": "História"}],
  "lists": [{"id": "74000000-0000-4000-8000-000000000001", "name": "Estudos"}],
  "listItems": [],
  "sessions": [],
  "activeListId": "74000000-0000-4000-8000-000000000001"
}');
commit;

begin;
-- Future write RPCs must acquire the workspace lock before mutating its records.
select owner_id from study_sync.workspaces
where owner_id = '71000000-0000-4000-8000-000000000001' for update;

update study_sync.records
set body = jsonb_set(body, '{name}', '"História do Brasil"')
where owner_id = '71000000-0000-4000-8000-000000000001' and kind = 'disciplines';
delete from study_sync.records
where owner_id = '71000000-0000-4000-8000-000000000001' and kind = 'lists';
update study_sync.workspaces set active_list_id = null
where owner_id = '71000000-0000-4000-8000-000000000001';
commit;

begin;
update study_sync.records set body = body
where owner_id = '71000000-0000-4000-8000-000000000001';
commit;

begin;
delete from study_sync.records
where owner_id = '71000000-0000-4000-8000-000000000001';
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000001', true);

do $$
declare
  page jsonb;
begin
  if has_function_privilege('anon', 'public.read_workspace_changes(bigint,integer)', 'EXECUTE')
    or has_table_privilege('authenticated', 'study_sync.workspace_changes', 'SELECT, INSERT, UPDATE, DELETE') then
    raise exception 'Unexpected feed privileges';
  end if;

  perform public.import_initial_workspace('72000000-0000-4000-8000-000000000001', '{
    "version": 1,
    "disciplines": [{"id": "73000000-0000-4000-8000-000000000001", "name": "História"}],
    "lists": [{"id": "74000000-0000-4000-8000-000000000001", "name": "Estudos"}],
    "listItems": [],
    "sessions": [],
    "activeListId": "74000000-0000-4000-8000-000000000001"
  }');

  page := public.read_workspace_changes(0, 1);
  if not (page @> '{
    "version": 1, "cursor": "1", "hasMore": true, "revisions": [{
      "revision": "1", "changes": [
        {"kind": "activeListId", "value": "74000000-0000-4000-8000-000000000001"},
        {"kind": "lists", "value": {"name": "Estudos"}},
        {"kind": "disciplines", "value": {"name": "História"}}
      ]
    }]
  }') or jsonb_array_length(page->'revisions') <> 1 then
    raise exception 'Import was split or first page was invalid: %', page;
  end if;

  page := public.read_workspace_changes((page->>'cursor')::bigint, 1);
  if not (page @> '{
    "cursor": "2", "hasMore": false, "revisions": [{
      "revision": "2", "changes": [
        {"kind": "activeListId", "value": null},
        {"kind": "lists", "id": "74000000-0000-4000-8000-000000000001", "value": null},
        {"kind": "disciplines", "value": {"name": "História do Brasil"}}
      ]
    }]
  }') then
    raise exception 'Update, removal or selection was missing: %', page;
  end if;

  if public.read_workspace_changes(2) <> '{"version": 1, "cursor": "2", "hasMore": false, "revisions": []}' then
    raise exception 'Replay, no-op update or rollback generated an extra revision';
  end if;

  perform set_config('request.jwt.claim.sub', '71000000-0000-4000-8000-000000000002', true);
  if public.read_workspace_changes() <> '{"version": 1, "cursor": "0", "hasMore": false, "revisions": []}' then
    raise exception 'The feed returned another account''s data';
  end if;

  begin
    perform public.read_workspace_changes(-1, 20);
    raise exception 'Invalid cursor was accepted';
  exception when invalid_parameter_value then
    null;
  end;
end;
$$;

reset role;
delete from auth.users where id in (
  '71000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000002'
);
commit;
