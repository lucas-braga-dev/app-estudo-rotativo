begin;

create table study_sync.workspace_revisions (
  owner_id uuid not null references study_sync.workspaces(owner_id) on delete cascade,
  revision bigint not null,
  transaction_id xid8 not null,
  primary key (owner_id, revision),
  unique (owner_id, transaction_id)
);

create table study_sync.workspace_changes (
  owner_id uuid not null,
  revision bigint not null,
  kind text not null check (kind in ('disciplines', 'lists', 'listItems', 'sessions', 'activeListId')),
  id uuid not null,
  body jsonb,
  primary key (owner_id, revision, kind, id),
  foreign key (owner_id, revision)
    references study_sync.workspace_revisions(owner_id, revision) on delete cascade
);

alter table study_sync.workspace_revisions enable row level security;
alter table study_sync.workspace_changes enable row level security;
revoke all on study_sync.workspace_revisions, study_sync.workspace_changes from public, anon, authenticated;

-- Bootstrap the feed for accounts imported before this migration.
lock table study_sync.workspaces, study_sync.records in share row exclusive mode;

insert into study_sync.workspace_revisions (owner_id, revision, transaction_id)
select owner_id, 1, pg_current_xact_id() from study_sync.workspaces;

insert into study_sync.workspace_changes (owner_id, revision, kind, id, body)
select owner_id, 1, kind, id, body from study_sync.records
union all
select owner_id, 1, 'activeListId', owner_id, jsonb_build_object('value', active_list_id)
from study_sync.workspaces;

create function study_sync.append_workspace_change(p_owner_id uuid, p_kind text, p_id uuid, p_body jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  current_revision bigint;
  current_transaction xid8 := pg_current_xact_id();
begin
  -- Use the same account lock as the write RPCs so revision order follows commit order.
  perform 1 from study_sync.workspaces w where w.owner_id = p_owner_id for update;
  if not found then
    return; -- The workspace itself is being deleted.
  end if;

  select r.revision into current_revision
  from study_sync.workspace_revisions r
  where r.owner_id = p_owner_id and r.transaction_id = current_transaction;

  if not found then
    select coalesce(max(r.revision), 0) + 1 into current_revision
    from study_sync.workspace_revisions r where r.owner_id = p_owner_id;

    insert into study_sync.workspace_revisions (owner_id, revision, transaction_id)
    values (p_owner_id, current_revision, current_transaction);
  end if;

  insert into study_sync.workspace_changes (owner_id, revision, kind, id, body)
  values (p_owner_id, current_revision, p_kind, p_id, p_body)
  on conflict (owner_id, revision, kind, id) do update set body = excluded.body;
end;
$$;

create function study_sync.capture_record_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform study_sync.append_workspace_change(old.owner_id, old.kind, old.id, null);
  elsif tg_op = 'INSERT' or new.body is distinct from old.body then
    perform study_sync.append_workspace_change(new.owner_id, new.kind, new.id, new.body);
  end if;
  return null;
end;
$$;

create function study_sync.capture_active_list_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform study_sync.append_workspace_change(
    new.owner_id, 'activeListId', new.owner_id, jsonb_build_object('value', new.active_list_id)
  );
  return null;
end;
$$;

create trigger capture_record_change
after insert or update of body or delete on study_sync.records
for each row execute function study_sync.capture_record_change();

create trigger capture_active_list_change
after update of active_list_id on study_sync.workspaces
for each row when (new.active_list_id is distinct from old.active_list_id)
execute function study_sync.capture_active_list_change();

create function study_sync.read_workspace_changes(p_after bigint default 0, p_limit integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  caller_id uuid := auth.uid();
  result jsonb;
begin
  if caller_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;
  if p_after is null or p_after < 0 or p_limit is null or p_limit not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Invalid workspace cursor or page size';
  end if;

  with candidates as materialized (
    select r.revision from study_sync.workspace_revisions r
    where r.owner_id = caller_id and r.revision > p_after
    order by r.revision
    limit p_limit + 1
  ),
  page as (
    select revision from candidates order by revision limit p_limit
  ),
  revisions as (
    select p.revision, jsonb_agg(
      case when c.kind = 'activeListId'
        then jsonb_build_object('kind', c.kind, 'value', c.body->'value')
        else jsonb_build_object('kind', c.kind, 'id', c.id, 'value', c.body)
      end order by c.kind, c.id
    ) as changes
    from page p
    join study_sync.workspace_changes c on c.owner_id = caller_id and c.revision = p.revision
    group by p.revision
  )
  select jsonb_build_object(
    'version', 1,
    'cursor', coalesce(max(revision), p_after)::text,
    'hasMore', (select count(*) > p_limit from candidates),
    'revisions', coalesce(jsonb_agg(jsonb_build_object(
      'revision', revision::text, 'changes', changes
    ) order by revision), '[]'::jsonb)
  ) into result from revisions;

  return result;
end;
$$;

create function public.read_workspace_changes(p_after bigint default 0, p_limit integer default 20)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select study_sync.read_workspace_changes(p_after, p_limit);
$$;

revoke all on function study_sync.append_workspace_change(uuid, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function study_sync.capture_record_change() from public, anon, authenticated;
revoke all on function study_sync.capture_active_list_change() from public, anon, authenticated;
revoke all on function study_sync.read_workspace_changes(bigint, integer) from public, anon, authenticated;
revoke all on function public.read_workspace_changes(bigint, integer) from public, anon, authenticated;
grant execute on function study_sync.read_workspace_changes(bigint, integer) to authenticated;
grant execute on function public.read_workspace_changes(bigint, integer) to authenticated;

commit;
