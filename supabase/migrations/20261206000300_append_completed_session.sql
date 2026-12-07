begin;

create table study_sync.completed_session_receipts (
  owner_id uuid not null references study_sync.workspaces(owner_id) on delete cascade,
  session_id uuid not null,
  payload_hash bytea not null,
  primary key (owner_id, session_id)
);

alter table study_sync.completed_session_receipts enable row level security;
revoke all on study_sync.completed_session_receipts from public, anon, authenticated;

create function study_sync.append_completed_session(p_session jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  new_id uuid;
  session_list_id uuid;
  session_discipline_id uuid;
  existing_body jsonb;
  body_hash bytea;
  saved_hash bytea;
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  if jsonb_typeof(p_session) is distinct from 'object'
    or p_session->>'status' is distinct from 'concluida'
    or (p_session->>'type' in ('teorica', 'pratica')) is not true
    or nullif(btrim(p_session->>'topic'), '') is null
    or (length(p_session->>'notes') <= 500) is not true
    or (p_session->>'startedAt' is null or p_session->>'endedAt' is null)
    or (p_session->>'endedAt')::timestamptz < (p_session->>'startedAt')::timestamptz
    or jsonb_typeof(p_session->'registeredAt') is distinct from 'number'
    or jsonb_typeof(p_session->'startOffset') is distinct from 'number'
    or jsonb_typeof(p_session->'endOffset') is distinct from 'number' then
    raise exception using errcode = '22023', message = 'Invalid completed session';
  end if;

  new_id := (p_session->>'id')::uuid;
  session_list_id := (p_session->>'listId')::uuid;
  session_discipline_id := (p_session->>'disciplineId')::uuid;
  if new_id is null or (session_list_id is null) <> (session_discipline_id is null) then
    raise exception using errcode = '22023', message = 'Invalid completed session references';
  end if;

  perform 1 from study_sync.workspaces where owner_id = caller_id for update;
  if not found then
    return 'dependency_missing';
  end if;

  body_hash := pg_catalog.sha256(pg_catalog.convert_to(p_session::text, 'UTF8'));
  select r.payload_hash into saved_hash from study_sync.completed_session_receipts r
  where r.owner_id = caller_id and r.session_id = new_id;
  if found then
    return case when saved_hash = body_hash then 'accepted' else 'conflict' end;
  end if;

  select r.body into existing_body from study_sync.records r
  where r.owner_id = caller_id and r.kind = 'sessions' and r.id = new_id;
  if found then
    if existing_body is distinct from p_session then
      return 'conflict';
    end if;
  else
    if session_discipline_id is not null and not exists (
      select 1 from study_sync.records r
      where r.owner_id = caller_id and r.kind = 'disciplines' and r.id = session_discipline_id
    ) then
      return 'dependency_missing';
    end if;
    if session_list_id is not null and not exists (
      select 1 from study_sync.records r
      where r.owner_id = caller_id and r.kind = 'lists' and r.id = session_list_id
    ) and (p_session->>'deletedListColor' ~ '^#[0-9a-fA-F]{6}$') is not true then
      return 'dependency_missing';
    end if;

    insert into study_sync.records (owner_id, kind, id, body)
    values (caller_id, 'sessions', new_id, p_session);
  end if;

  insert into study_sync.completed_session_receipts (owner_id, session_id, payload_hash)
  values (caller_id, new_id, body_hash);
  return 'accepted';
end;
$$;

create function public.append_completed_session(p_session jsonb)
returns text
language sql
security invoker
set search_path = ''
as $$
  select study_sync.append_completed_session(p_session);
$$;

revoke all on function study_sync.append_completed_session(jsonb) from public, anon, authenticated;
revoke all on function public.append_completed_session(jsonb) from public, anon, authenticated;
grant execute on function study_sync.append_completed_session(jsonb) to authenticated;
grant execute on function public.append_completed_session(jsonb) to authenticated;

commit;
