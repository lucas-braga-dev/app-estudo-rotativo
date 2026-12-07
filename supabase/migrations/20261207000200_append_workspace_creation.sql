begin;

create table study_sync.creation_receipts (
  owner_id uuid not null references study_sync.workspaces(owner_id) on delete cascade,
  kind text not null check (kind in ('disciplines', 'lists')),
  id uuid not null,
  payload_hash bytea not null,
  primary key (owner_id, kind, id)
);

alter table study_sync.creation_receipts enable row level security;
revoke all on study_sync.creation_receipts from public, anon, authenticated;

create function study_sync.append_workspace_creation(p_creation jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  entity_kind text := p_creation->>'kind';
  entity jsonb := p_creation->'record';
  entity_id uuid := (entity->>'id')::uuid;
  items jsonb := p_creation->'items';
  item jsonb;
  item_id uuid;
  discipline_id uuid;
  seen_ids uuid[] := '{}';
  seen_disciplines uuid[] := '{}';
  body_hash bytea := pg_catalog.sha256(pg_catalog.convert_to(p_creation::text, 'UTF8'));
  saved_hash bytea;
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  if (entity_kind in ('disciplines', 'lists')) is not true
    or entity_id is null or entity->>'id' is distinct from entity_id::text
    or nullif(btrim(entity->>'name'), '') is null
    or (entity->>'color' ~ '^#[0-9a-fA-F]{6}$') is not true
    or jsonb_typeof(entity->'createdAt') is distinct from 'number' then
    raise exception using errcode = '22023', message = 'Invalid new record';
  end if;

  perform 1 from study_sync.workspaces where owner_id = caller_id for update;
  if not found then return 'dependency_missing'; end if;

  select r.payload_hash into saved_hash from study_sync.creation_receipts r
  where r.owner_id = caller_id and r.kind = entity_kind and r.id = entity_id;
  if found then
    return case when saved_hash = body_hash then 'accepted' else 'conflict' end;
  end if;

  if exists (select 1 from study_sync.records r
    where r.owner_id = caller_id and r.kind = entity_kind and r.id = entity_id) then
    return 'conflict';
  end if;

  if entity_kind = 'disciplines' then
    if (entity->>'category' in ('humanas', 'exatas')) is not true then
      raise exception using errcode = '22023', message = 'Invalid discipline';
    end if;
  else
    if jsonb_typeof(items) is distinct from 'array' then
      raise exception using errcode = '22023', message = 'Invalid list items';
    end if;
    for item in select value from jsonb_array_elements(items) loop
      item_id := (item->>'id')::uuid;
      discipline_id := (item->>'disciplineId')::uuid;
      if item_id is null or item->>'id' is distinct from item_id::text
        or discipline_id is null or item->>'disciplineId' is distinct from discipline_id::text
        or item->>'listId' is distinct from entity_id::text
        or item_id = any(seen_ids) or discipline_id = any(seen_disciplines)
        or jsonb_typeof(item->'position') is distinct from 'number'
        or jsonb_typeof(item->'originalPosition') is distinct from 'number'
        or (item->>'position' ~ '^[0-9]+$') is not true
        or (item->>'originalPosition' ~ '^[0-9]+$') is not true then
        raise exception using errcode = '22023', message = 'Invalid list item';
      end if;
      if not exists (select 1 from study_sync.records r
        where r.owner_id = caller_id and r.kind = 'disciplines' and r.id = discipline_id) then
        return 'dependency_missing';
      end if;
      if exists (select 1 from study_sync.records r
        where r.owner_id = caller_id and r.kind = 'listItems' and r.id = item_id) then
        return 'conflict';
      end if;
      seen_ids := array_append(seen_ids, item_id);
      seen_disciplines := array_append(seen_disciplines, discipline_id);
    end loop;
    if entity->>'pendingItemId' is not null and (
      not ((entity->>'pendingItemId')::uuid = any(seen_ids))
      or entity->>'pendingItemId' is distinct from ((entity->>'pendingItemId')::uuid)::text
    ) then
      raise exception using errcode = '22023', message = 'Invalid pending item';
    end if;
  end if;

  insert into study_sync.records (owner_id, kind, id, body)
  values (caller_id, entity_kind, entity_id, entity);
  if entity_kind = 'lists' then
    insert into study_sync.records (owner_id, kind, id, body)
    select caller_id, 'listItems', (value->>'id')::uuid, value from jsonb_array_elements(items);
  end if;
  insert into study_sync.creation_receipts (owner_id, kind, id, payload_hash)
  values (caller_id, entity_kind, entity_id, body_hash);
  return 'accepted';
end;
$$;

create function public.append_workspace_creation(p_creation jsonb)
returns text
language sql
security invoker
set search_path = ''
as $$
  select study_sync.append_workspace_creation(p_creation);
$$;

revoke all on function study_sync.append_workspace_creation(jsonb) from public, anon, authenticated;
revoke all on function public.append_workspace_creation(jsonb) from public, anon, authenticated;
grant execute on function study_sync.append_workspace_creation(jsonb) to authenticated;
grant execute on function public.append_workspace_creation(jsonb) to authenticated;

commit;
