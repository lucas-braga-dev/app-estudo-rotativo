begin;

create schema if not exists study_sync;
revoke all on schema study_sync from public, anon, authenticated;
grant usage on schema study_sync to authenticated;

create table study_sync.workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  active_list_id uuid
);

create table study_sync.records (
  owner_id uuid not null references study_sync.workspaces(owner_id) on delete cascade,
  kind text not null check (kind in ('disciplines', 'lists', 'listItems', 'sessions')),
  id uuid not null,
  body jsonb not null,
  primary key (owner_id, kind, id)
);

create table study_sync.initial_imports (
  owner_id uuid not null references study_sync.workspaces(owner_id) on delete cascade,
  operation_id uuid not null,
  payload_hash bytea not null,
  primary key (owner_id, operation_id)
);

alter table study_sync.workspaces enable row level security;
alter table study_sync.records enable row level security;
alter table study_sync.initial_imports enable row level security;

revoke all on all tables in schema study_sync from public, anon, authenticated;

create function study_sync.import_initial_workspace(p_operation_id uuid, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  payload_hash bytea := pg_catalog.sha256(pg_catalog.convert_to(p_payload::text, 'UTF8'));
  received_hash bytea;
  entity_kind text;
  entity jsonb;
  entity_id uuid;
  existing_lists boolean;
  base_name text;
  candidate_name text;
  suffix_number integer;
  active_id uuid;
  snapshot jsonb := '{"version": 1}'::jsonb;
  entities jsonb;
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  if p_operation_id is null or p_payload->'version' is distinct from '1'::jsonb then
    raise exception using errcode = '22023', message = 'Invalid initial import';
  end if;

  insert into study_sync.workspaces (owner_id) values (caller_id)
  on conflict do nothing;

  -- Hold the same account lock throughout import and response generation.
  select w.active_list_id into active_id
  from study_sync.workspaces w where w.owner_id = caller_id for update;

  select i.payload_hash into received_hash
  from study_sync.initial_imports i
  where i.owner_id = caller_id and i.operation_id = p_operation_id;

  if found then
    if received_hash is distinct from payload_hash then
      raise exception using errcode = '22023', message = 'Operation ID already used with a different payload';
    end if;
  else
    select exists (
      select 1 from study_sync.records r where r.owner_id = caller_id and r.kind = 'lists'
    ) into existing_lists;

    foreach entity_kind in array array['disciplines', 'lists', 'listItems', 'sessions'] loop
      if jsonb_typeof(p_payload->entity_kind) is distinct from 'array' then
        raise exception using errcode = '22023', message = 'Invalid record collection';
      end if;

      for entity in select value from jsonb_array_elements(p_payload->entity_kind) loop
        entity_id := (entity->>'id')::uuid;
        if entity_id is null then
          raise exception using errcode = '22023', message = 'Missing record ID';
        end if;

        if entity_kind = 'lists' then
          base_name := entity->>'name';
          if nullif(btrim(base_name), '') is null then
            raise exception using errcode = '22023', message = 'Missing list name';
          end if;
          if existing_lists then
            base_name := base_name || ' - local';
            candidate_name := base_name;
            suffix_number := 2;
            while exists (
              select 1 from study_sync.records r
              where r.owner_id = caller_id and r.kind = 'lists' and r.body->>'name' = candidate_name
            ) loop
              candidate_name := base_name || ' ' || suffix_number;
              suffix_number := suffix_number + 1;
            end loop;
            entity := jsonb_set(entity, '{name}', to_jsonb(candidate_name));
          end if;
        elsif entity_kind = 'listItems' then
          if not exists (
            select 1 from study_sync.records r
            where r.owner_id = caller_id and r.kind = 'lists' and r.id = (entity->>'listId')::uuid
          ) or not exists (
            select 1 from study_sync.records r
            where r.owner_id = caller_id and r.kind = 'disciplines' and r.id = (entity->>'disciplineId')::uuid
          ) then
            raise exception using errcode = '22023', message = 'Invalid list item references';
          end if;
        elsif entity_kind = 'sessions' and entity->>'status' is distinct from 'concluida' then
          raise exception using errcode = '22023', message = 'Only completed sessions can be imported';
        end if;

        insert into study_sync.records (owner_id, kind, id, body)
        values (caller_id, entity_kind, entity_id, entity);
      end loop;
    end loop;

    if not existing_lists then
      active_id := (p_payload->>'activeListId')::uuid;
      if active_id is not null and not exists (
        select 1 from study_sync.records r
        where r.owner_id = caller_id and r.kind = 'lists' and r.id = active_id
      ) then
        raise exception using errcode = '22023', message = 'Invalid active list';
      end if;
      update study_sync.workspaces set active_list_id = active_id where owner_id = caller_id;
    end if;

    insert into study_sync.initial_imports (owner_id, operation_id, payload_hash)
    values (caller_id, p_operation_id, payload_hash);
  end if;

  foreach entity_kind in array array['disciplines', 'lists', 'listItems', 'sessions'] loop
    select coalesce(jsonb_agg(r.body order by r.id), '[]'::jsonb) into entities
    from study_sync.records r where r.owner_id = caller_id and r.kind = entity_kind;
    snapshot := snapshot || jsonb_build_object(entity_kind, entities);
  end loop;

  return snapshot || jsonb_build_object('activeListId', active_id);
end;
$$;

create function public.import_initial_workspace(p_operation_id uuid, p_payload jsonb)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select study_sync.import_initial_workspace(p_operation_id, p_payload);
$$;

revoke all on function study_sync.import_initial_workspace(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.import_initial_workspace(uuid, jsonb) from public, anon, authenticated;
grant execute on function study_sync.import_initial_workspace(uuid, jsonb) to authenticated;
grant execute on function public.import_initial_workspace(uuid, jsonb) to authenticated;

commit;
