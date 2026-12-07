-- Run as the database administrator in an isolated database after the migrations.
begin;
insert into auth.users (id) values
  ('81000000-0000-4000-8000-000000000001'),
  ('81000000-0000-4000-8000-000000000002');
set local role authenticated;

do $$
declare
  session_body jsonb := '{
    "id": "82000000-0000-4000-8000-000000000001",
    "status": "concluida", "type": "teorica", "topic": "Redes", "notes": "Revisar",
    "startedAt": "2026-12-06T12:00:00.000Z", "endedAt": "2026-12-06T12:30:00.000Z",
    "startOffset": 180, "endOffset": 180, "registeredAt": 1796558400000,
    "listId": null, "disciplineId": null, "freeDiscipline": null
  }';
  page jsonb;
begin
  if has_function_privilege('anon', 'public.append_completed_session(jsonb)', 'EXECUTE')
    or has_table_privilege('authenticated', 'study_sync.completed_session_receipts', 'SELECT, INSERT') then
    raise exception 'Unexpected session upload privileges';
  end if;

  perform set_config('request.jwt.claim.sub', '81000000-0000-4000-8000-000000000001', true);
  if public.append_completed_session(session_body) <> 'dependency_missing' then
    raise exception 'Upload was accepted before the account had a workspace';
  end if;
  perform public.import_initial_workspace('83000000-0000-4000-8000-000000000001',
    '{"version":1,"disciplines":[],"lists":[],"listItems":[],"sessions":[],"activeListId":null}');

  if public.append_completed_session(session_body || '{
    "id": "82000000-0000-4000-8000-000000000002",
    "listId": "84000000-0000-4000-8000-000000000001",
    "disciplineId": "85000000-0000-4000-8000-000000000001"
  }') <> 'dependency_missing' then
    raise exception 'Upload was accepted with missing dependencies';
  end if;
  if public.append_completed_session(session_body) <> 'accepted'
    or public.append_completed_session(session_body) <> 'accepted'
    or public.append_completed_session(jsonb_set(session_body, '{notes}', '"Outras notas"')) <> 'conflict' then
    raise exception 'Replaying the upload changed the result';
  end if;
  page := public.read_workspace_changes();
  if page->>'cursor' <> '1'
    or jsonb_array_length(page->'revisions'->0->'changes') <> 1
    or page->'revisions'->0->'changes'->0->'value' is distinct from session_body then
    raise exception 'Upload did not publish exactly one session revision';
  end if;

  perform set_config('request.jwt.claim.sub', '81000000-0000-4000-8000-000000000002', true);
  if public.read_workspace_changes()->>'cursor' <> '0'
    or public.append_completed_session(session_body) <> 'dependency_missing' then
    raise exception 'A separate account saw the session or its receipt';
  end if;
end;
$$;

rollback;
